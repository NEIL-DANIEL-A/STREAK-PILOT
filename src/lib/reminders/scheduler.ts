import { DateTime } from "luxon";
import {
  activeTierRules,
  evaluateRule,
  expandBadgeRecords,
  getBadge,
  getDailyPeriodWindow,
  getWeeklyPeriodWindow,
  normalizeTimezone,
} from "@/lib/engine";
import type { ActivityRecord, ChallengeRule } from "@/lib/engine";

export interface UserReminderProfile {
  userId: string;
  enabled: boolean;
  timezone: string;
  advanceHours: number;
  /** Local hours to remind at, one reminder each. Empty leaves it automatic. */
  pushHours?: number[];
}

export interface ReminderCandidate {
  userId: string;
  achievementId: string;
  challengeId: string;
  title: string;
  body: string;
  url: string;
  idempotencyKey: string;
  urgency: "critical" | "high" | "normal";
}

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

/**
 * Determines which reminders should be dispatched right now for a given user,
 * respecting completion state, and idempotency keys already sent.
 */
export function computePendingReminders(
  profile: UserReminderProfile,
  rules: ChallengeRule[],
  records: ActivityRecord[],
  sentIdempotencyKeys: Set<string>,
  now: Date = new Date()
): ReminderCandidate[] {
  if (!profile.enabled) return [];

  const candidates: ReminderCandidate[] = [];

  const allRecords = expandBadgeRecords(rules, records);

  for (const rule of activeTierRules(rules, allRecords, now)) {
    const evalRes = evaluateRule(
      {
        ...rule,
        reminderConfig: {
          enabled: rule.reminderConfig?.enabled ?? true,
          advanceHours: rule.reminderConfig?.advanceHours ?? profile.advanceHours,
          dailyHour: rule.reminderConfig?.dailyHour,
        },
      },
      allRecords,
      now
    );

    const hoursLeft = (new Date(evalRes.currentPeriodEnd).getTime() - now.getTime()) / 3_600_000;
    const closingSoon =
      (rule.reminderConfig?.enabled ?? true) &&
      evalRes.isDue &&
      hoursLeft > 0 &&
      hoursLeft <= (rule.reminderConfig?.advanceHours ?? profile.advanceHours);

    const isFinalCall = hoursLeft > 0 && hoursLeft <= 2;
    let due = evalRes.shouldSendReminder || closingSoon;
    let slot: number | undefined;
    if (profile.pushHours?.length) {
      // Exactly the chosen times. Weekly tasks only on their last day.
      slot = latestSlot(now, profile.timezone, profile.pushHours);
      due =
        slot !== undefined &&
        (rule.reminderConfig?.enabled ?? true) &&
        hoursLeft > 0 &&
        (rule.frequency === "daily" || (rule.frequency === "weekly" && hoursLeft <= 30));
    }
    if (!due || evalRes.isCompletedForCurrentPeriod) continue;
    const label = getBadge(rule.badgeId)?.action ?? rule.title;

    const isWeekly =
      rule.ruleType === "WEEKLY_STREAK" || rule.ruleType === "CONSECUTIVE_WEEKLY";
    const periodKey = isWeekly
      ? getWeeklyPeriodWindow(now, rule.timezone, rule.weekStartDay ?? 1, rule.dailyResetHour ?? 0).key
      : getDailyPeriodWindow(now, rule.timezone, rule.dailyResetHour ?? 0).key;

    const urgency: "critical" | "high" | "normal" = evalRes.streakAtRisk
      ? "critical"
      : evalRes.isDue
        ? "high"
        : "normal";

    const idempotencyKey = `rem:${profile.userId}:${rule.id}:${periodKey}:${
      slot !== undefined ? `h${slot}` : `${urgency}${isFinalCall ? ":final" : ""}`
    }`;
    if (sentIdempotencyKeys.has(idempotencyKey)) {
      continue;
    }

    const body = evalRes.streakAtRisk
      ? `Your ${evalRes.currentStreak}-${isWeekly ? "week" : "day"} streak is at risk! Complete "${label}" before reset.`
      : `"${label}" is due soon.`;
    const resetLocal = DateTime.fromISO(evalRes.currentPeriodEnd)
      .setZone(normalizeTimezone(profile.timezone))
      .toFormat("ccc h:mm a");

    candidates.push({
      userId: profile.userId,
      achievementId: rule.id,
      challengeId: rule.challengeId,
      title: `${isFinalCall ? "Last call" : evalRes.streakAtRisk ? "Streak at Risk" : "Reminder"}: ${label}`,
      body: `${body} Resets ${resetLocal} your time.`,
      url: `/dashboard?highlight=${encodeURIComponent(rule.id)}`,
      idempotencyKey,
      urgency,
    });
  }

  return candidates;
}
