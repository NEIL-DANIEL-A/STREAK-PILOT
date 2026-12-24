import { DateTime } from "luxon";
import {
  activeTierRules,
  evaluateRule,
  expandBadgeRecords,
  getBadge,
  getDailyPeriodWindow,
  normalizeTimezone,
} from "@/lib/engine";
import type { ActivityRecord, ChallengeRule, RuleEvaluation } from "@/lib/engine";

export interface UserReminderProfile {
  userId: string;
  enabled: boolean;
  timezone: string;
  /** Local hours to remind at, one reminder each. Empty means one summary at noon. */
  pushHours?: number[];
}

export interface ReminderCandidate {
  userId: string;
  /** Absent on the noon summary, which covers several tasks. */
  achievementId?: string;
  challengeId?: string;
  title: string;
  body: string;
  url: string;
  idempotencyKey: string;
  urgency: "critical" | "high" | "normal";
}

/** How the noon summary names each task. */
const SHORT_LABELS: Record<string, string> = {
  visit: "visit",
  like: "like",
  publish_article: "article",
  wish_vote: "wish vote",
  poll_vote: "poll vote",
};

/** When a local hour comes round in the reset day that is running. */
function timeInResetDay(now: Date, timezone: string, hour: number): Date | undefined {
  const day = getDailyPeriodWindow(now, "UTC");
  const local = DateTime.fromJSDate(now).setZone(normalizeTimezone(timezone));
  return [-1, 0, 1]
    .map((d) => local.plus({ days: d }).set({ hour, minute: 0, second: 0 }).toJSDate())
    .find((at) => at >= new Date(day.startUtc) && at < new Date(day.endUtc));
}

/**
 * When to send for the user's chosen hour. If it would come too late to act,
 * three hours before the reset instead.
 */
export function chosenSendTime(now: Date, timezone: string, hour: number): Date {
  const reset = new Date(getDailyPeriodWindow(now, "UTC").endUtc).getTime();
  const chosen = timeInResetDay(now, timezone, hour);
  return chosen && chosen.getTime() <= reset - 3_600_000
    ? chosen
    : new Date(reset - 3 * 3_600_000);
}

/** The latest of the chosen hours that has already come round today. */
function latestSlot(now: Date, timezone: string, hours: number[]): number | undefined {
  return hours
    .map((hour) => ({ hour, at: timeInResetDay(now, timezone, hour) }))
    .filter((s) => s.at && s.at <= now)
    .sort((a, b) => b.at!.getTime() - a.at!.getTime())[0]?.hour;
}

interface StreakTask {
  rule: ChallengeRule;
  evalRes: RuleEvaluation;
  label: string;
}

/** The daily and weekly tasks being worked on, ticked or not. */
function streakTasks(rules: ChallengeRule[], records: ActivityRecord[], now: Date): StreakTask[] {
  const allRecords = expandBadgeRecords(rules, records);
  return activeTierRules(rules, allRecords, now).flatMap((rule) => {
    if (rule.frequency !== "daily" && rule.frequency !== "weekly") return [];
    if (rule.reminderConfig?.enabled === false) return [];
    const evalRes = evaluateRule(rule, allRecords, now);
    if (evalRes.isDeadlinePassed) return [];
    return [{ rule, evalRes, label: getBadge(rule.badgeId)?.action ?? rule.title }];
  });
}

const resetLocal = (end: string, timezone: string) =>
  DateTime.fromISO(end).setZone(normalizeTimezone(timezone)).toFormat("ccc h:mm a");

/** What a reminder says about one task that is still unticked. */
function taskText({ rule, evalRes, label }: StreakTask, timezone: string, now: Date) {
  const hoursLeft = (new Date(evalRes.currentPeriodEnd).getTime() - now.getTime()) / 3_600_000;
  const unit = rule.frequency === "weekly" ? "week" : "day";
  const step = evalRes.currentStreak + 1;
  const deadline = `by ${resetLocal(evalRes.currentPeriodEnd, timezone)}`;
  const progress = `${unit === "week" ? "Week" : "Day"} ${step} of ${rule.targetValue}, ${deadline}.`;
  return {
    title: hoursLeft <= 2 ? `Last call: ${label}` : label,
    body:
      step >= rule.targetValue
        ? `Earns your ${rule.title} badge. Last ${unit}, ${deadline}.`
        : evalRes.streakAtRisk
          ? `Keep your ${evalRes.currentStreak}-${unit} streak. ${progress}`
          : `Start a new streak. ${progress}`,
  };
}

/**
 * What "Send test" shows: the user's longest running streak, worded as its
 * reminder, or as done if it is already ticked.
 */
export function testReminder(
  rules: ChallengeRule[],
  records: ActivityRecord[],
  timezone: string,
  now: Date = new Date()
): { title: string; body: string } {
  const [task] = streakTasks(rules, records, now).sort(
    (a, b) => b.evalRes.currentStreak - a.evalRes.currentStreak
  );
  if (!task) {
    return {
      title: "Test: notifications are on",
      body: "You have no streak to be reminded about right now.",
    };
  }
  const { rule, evalRes, label } = task;
  const text = taskText(task, timezone, now);
  if (!evalRes.isCompletedForCurrentPeriod) return { ...text, title: `Test: ${text.title}` };
  const weekly = rule.frequency === "weekly";
  return {
    title: `Test: ${label}`,
    body: `Done for ${weekly ? "this week" : "today"}. Your streak is at ${weekly ? "week" : "day"} ${evalRes.currentStreak} of ${rule.targetValue}.`,
  };
}

/**
 * Determines which reminders should be dispatched right now for a given user:
 * one per unticked task at each chosen time, or, with no times chosen, a single
 * summary of the unticked tasks at noon.
 */
export function computePendingReminders(
  profile: UserReminderProfile,
  rules: ChallengeRule[],
  records: ActivityRecord[],
  sentIdempotencyKeys: Set<string>,
  now: Date = new Date()
): ReminderCandidate[] {
  if (!profile.enabled) return [];

  const chosen = profile.pushHours ?? [];
  const slot = latestSlot(now, profile.timezone, chosen.length ? chosen : [12]);
  if (slot === undefined) return [];

  const unticked = streakTasks(rules, records, now).filter(
    (t) => !t.evalRes.isCompletedForCurrentPeriod
  );

  // Keyed by day, so a time repeats daily, for weekly tasks too.
  const day = getDailyPeriodWindow(now, "UTC");

  if (!chosen.length) {
    const key = `rem:${profile.userId}:noon:${day.key}`;
    if (unticked.length === 0 || sentIdempotencyKeys.has(key)) return [];
    const summary = unticked
      .map((t) => SHORT_LABELS[t.rule.requiredActivity] ?? t.label)
      .join(", ");
    return [
      {
        userId: profile.userId,
        title: `${unticked.length} ${unticked.length === 1 ? "task" : "tasks"} left today`,
        body: `${summary.charAt(0).toUpperCase()}${summary.slice(1)}. Next reset ${resetLocal(day.endUtc, profile.timezone)}.`,
        url: "/dashboard",
        idempotencyKey: key,
        urgency: "normal",
      },
    ];
  }

  return unticked.flatMap((task): ReminderCandidate[] => {
    const { rule, evalRes } = task;
    const idempotencyKey = `rem:${profile.userId}:${rule.id}:${day.key}:h${slot}`;
    if (sentIdempotencyKeys.has(idempotencyKey)) return [];

    return [
      {
        userId: profile.userId,
        achievementId: rule.id,
        challengeId: rule.challengeId,
        ...taskText(task, profile.timezone, now),
        url: `/dashboard?highlight=${encodeURIComponent(rule.id)}`,
        idempotencyKey,
        urgency: evalRes.streakAtRisk ? "critical" : "high",
      },
    ];
  });
}
