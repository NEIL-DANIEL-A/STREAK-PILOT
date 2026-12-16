import { getDailyPeriodWindow, getWeeklyPeriodWindow } from "./timezone";
import type { ChallengeRule } from "./types";

/**
 * Idempotency key for a check-in: one per day or week for streaks, one ever for
 * one-off rules. Counted activities (reading) may repeat, so each gets its own.
 */
export function completionKey(
  achievementId: string,
  rule: ChallengeRule | undefined,
  now: Date = new Date()
): string {
  if (rule?.frequency === "daily") {
    return `${achievementId}:${getDailyPeriodWindow(now, rule.timezone, rule.dailyResetHour).key}`;
  }
  if (rule?.frequency === "weekly") {
    const week = getWeeklyPeriodWindow(now, rule.timezone, rule.weekStartDay, rule.dailyResetHour);
    return `${achievementId}:${week.key}`;
  }
  if (rule?.frequency === "once") return `${achievementId}:once`;
  return `${achievementId}:${now.getTime()}`;
}

/** The part of a rule that lives in `achievements.rule_configuration`. */
export function toRuleConfiguration(
  rule: Omit<ChallengeRule, "id" | "challengeId" | "startDate">
) {
  return {
    dailyResetHour: rule.dailyResetHour ?? 0,
    weekStartDay: rule.weekStartDay ?? 1,
    requiredConsecutivePeriods: rule.requiredConsecutivePeriods,
    reminderConfig: rule.reminderConfig,
    verificationStatus: rule.verificationStatus,
    sourceUrl: rule.sourceUrl,
    badgeId: rule.badgeId,
    earnedAt: rule.earnedAt,
    baseline: rule.baseline,
    setupAt: rule.setupAt,
  };
}
