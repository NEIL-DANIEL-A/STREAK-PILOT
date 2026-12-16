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

export interface QuietHoursConfig {
  enabled: boolean;
  startHour: number; // e.g. 22
  endHour: number; // e.g. 7
}

export interface UserReminderProfile {
  userId: string;
  enabled: boolean;
  timezone: string;
  quietHours: QuietHoursConfig;
  advanceHours: number;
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

/**
 * Returns true if `now` falls inside the user's configured quiet hours in their IANA timezone.
 */
export function isWithinQuietHours(
  now: Date,
  timezone: string,
  quietHours: QuietHoursConfig
): boolean {
  if (!quietHours.enabled) return false;
  const tz = normalizeTimezone(timezone);
  const localHour = DateTime.fromJSDate(now, { zone: "utc" }).setZone(tz).hour;
  const { startHour, endHour } = quietHours;

  if (startHour === endHour) return false;
  if (startHour < endHour) {
    return localHour >= startHour && localHour < endHour;
  }
  // Overnight window (e.g. 22:00 to 07:00)
  return localHour >= startHour || localHour < endHour;
}

/**
 * The last moment a reminder can still reach the user: the period's reset, or the
 * start of quiet hours when the reset falls inside them.
 */
export function reminderDeadline(
  periodEnd: Date,
  timezone: string,
  quietHours: QuietHoursConfig
): Date {
  if (!isWithinQuietHours(new Date(periodEnd.getTime() - 60_000), timezone, quietHours)) {
    return periodEnd;
  }
  const end = DateTime.fromJSDate(periodEnd).setZone(normalizeTimezone(timezone));
  let quietStart = end.set({ hour: quietHours.startHour, minute: 0, second: 0, millisecond: 0 });
  if (quietStart >= end) quietStart = quietStart.minus({ days: 1 });
  return quietStart.toJSDate();
}

/**
 * Determines which reminders should be dispatched right now for a given user,
 * respecting quiet hours, completion state, and idempotency keys already sent.
 */
export function computePendingReminders(
  profile: UserReminderProfile,
  rules: ChallengeRule[],
  records: ActivityRecord[],
  sentIdempotencyKeys: Set<string>,
  now: Date = new Date()
): { candidates: ReminderCandidate[]; skippedQuietHours: boolean } {
  if (!profile.enabled) {
    return { candidates: [], skippedQuietHours: false };
  }

  if (isWithinQuietHours(now, profile.timezone, profile.quietHours)) {
    return { candidates: [], skippedQuietHours: true };
  }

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

    const deadline = reminderDeadline(
      new Date(evalRes.currentPeriodEnd),
      profile.timezone,
      profile.quietHours
    );
    const hoursLeft = (deadline.getTime() - now.getTime()) / 3_600_000;
    const closingSoon =
      (rule.reminderConfig?.enabled ?? true) &&
      evalRes.isDue &&
      hoursLeft > 0 &&
      hoursLeft <= (rule.reminderConfig?.advanceHours ?? profile.advanceHours);

    if (!(evalRes.shouldSendReminder || closingSoon) || evalRes.isCompletedForCurrentPeriod) {
      continue;
    }
    const isFinalCall = hoursLeft > 0 && hoursLeft <= 2;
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

    const idempotencyKey = `rem:${profile.userId}:${rule.id}:${periodKey}:${urgency}${isFinalCall ? ":final" : ""}`;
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

  return { candidates, skippedQuietHours: false };
}
