import { DateTime } from "luxon";
import { evaluateRule, getDailyPeriodWindow, getWeeklyPeriodWindow, normalizeTimezone } from "@/lib/engine";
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

  for (const rule of rules) {
    const evalRes = evaluateRule(
      {
        ...rule,
        reminderConfig: {
          enabled: rule.reminderConfig?.enabled ?? true,
          advanceHours: rule.reminderConfig?.advanceHours ?? profile.advanceHours,
          dailyHour: rule.reminderConfig?.dailyHour,
        },
      },
      records,
      now
    );

    if (!evalRes.shouldSendReminder || evalRes.isCompletedForCurrentPeriod) {
      continue;
    }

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

    const idempotencyKey = `rem:${profile.userId}:${rule.id}:${periodKey}:${urgency}`;
    if (sentIdempotencyKeys.has(idempotencyKey)) {
      continue;
    }

    const body = evalRes.streakAtRisk
      ? `Your ${evalRes.currentStreak}-${isWeekly ? "week" : "day"} streak is at risk! Complete "${rule.title}" before reset.`
      : `"${rule.title}" is due soon (${rule.timezone}).`;

    candidates.push({
      userId: profile.userId,
      achievementId: rule.id,
      challengeId: rule.challengeId,
      title: evalRes.streakAtRisk ? `Streak at Risk: ${rule.title}` : `Reminder: ${rule.title}`,
      body,
      url: `/dashboard?highlight=${encodeURIComponent(rule.id)}`,
      idempotencyKey,
      urgency,
    });
  }

  return { candidates, skippedQuietHours: false };
}
