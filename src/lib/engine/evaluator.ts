import { DateTime } from "luxon";
import {
  getDailyPeriodWindow,
  getWeeklyPeriodWindow,
  nextDailyKey,
  nextWeeklyKey,
  normalizeTimezone,
  toZonedDateTime,
} from "./timezone";
import type { ActivityRecord, ChallengeRule, RuleEvaluation } from "./types";

/**
 * Deduplicates activity records by idempotencyKey (if present) or id,
 * and filters to records belonging to the rule's achievementId.
 */
function deduplicateRecords(
  achievementId: string,
  records: ActivityRecord[]
): ActivityRecord[] {
  const seen = new Set<string>();
  const result: ActivityRecord[] = [];

  for (const r of records) {
    if (r.achievementId !== achievementId) continue;
    const dedupKey = r.idempotencyKey ? `idem:${r.idempotencyKey}` : `id:${r.id}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    result.push(r);
  }

  return result.sort(
    (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
  );
}

/**
 * Evaluates a ChallengeRule against a set of ActivityRecords at a given point in time.
 * Pure, deterministic, and timezone-aware via Luxon.
 */
export function evaluateRule(
  rule: ChallengeRule,
  allRecords: ActivityRecord[],
  now: Date = new Date()
): RuleEvaluation {
  const tz = normalizeTimezone(rule.timezone);
  const resetHour = rule.dailyResetHour ?? 0;
  const weekStartDay = rule.weekStartDay ?? 1;
  const targetValue = Math.max(1, rule.targetValue || 1);
  const records = deduplicateRecords(rule.id, allRecords);

  const nowDt = DateTime.fromJSDate(now, { zone: "utc" }).setZone(tz);
  const startDt = toZonedDateTime(rule.startDate, tz).startOf("day");
  const endDt = rule.endDate ? toZonedDateTime(rule.endDate, tz).endOf("day") : null;
  const isDeadlinePassed = endDt ? nowDt > endDt : false;

  const isWeekly =
    rule.ruleType === "WEEKLY_STREAK" ||
    rule.ruleType === "CONSECUTIVE_WEEKLY" ||
    (rule.ruleType === "FLEXIBLE_RECURRING" && rule.frequency === "weekly");

  const isDaily =
    rule.ruleType === "DAILY_STREAK" ||
    (rule.ruleType === "FLEXIBLE_RECURRING" && rule.frequency === "daily");

  const currentWindow = isWeekly
    ? getWeeklyPeriodWindow(now, tz, weekStartDay, resetHour)
    : getDailyPeriodWindow(now, tz, resetHour);

  // Collect completed daily dates (always useful for heatmaps) and period keys
  const completedDailyKeys = new Set<string>();
  const completedPeriodKeys = new Set<string>();

  for (const rec of records) {
    const dWin = getDailyPeriodWindow(rec.completedAt, tz, resetHour);
    completedDailyKeys.add(dWin.key);

    if (isWeekly) {
      const wWin = getWeeklyPeriodWindow(rec.completedAt, tz, weekStartDay, resetHour);
      completedPeriodKeys.add(wWin.key);
    } else {
      completedPeriodKeys.add(dWin.key);
    }
  }

  const completedDates = Array.from(completedDailyKeys).sort();
  const isCompletedForCurrentPeriod = completedPeriodKeys.has(currentWindow.key);

  // Calculate streaks for daily/weekly rules
  let currentStreak = 0;
  let longestStreak = 0;
  const missedDates: string[] = [];

  if (isDaily || isWeekly) {
    const sortedKeys = Array.from(completedPeriodKeys).sort();

    // Longest streak calculation
    let run = 0;
    let prevKey: string | null = null;
    for (const k of sortedKeys) {
      if (prevKey === null) {
        run = 1;
      } else {
        const expectedNext = isWeekly ? nextWeeklyKey(prevKey, tz) : nextDailyKey(prevKey, tz);
        run = k === expectedNext ? run + 1 : 1;
      }
      if (run > longestStreak) longestStreak = run;
      prevKey = k;
    }

    // Current streak: count backwards from currentWindow.key (or previous period if today/this week is still open)
    const stepBack = (key: string): string => {
      if (isWeekly) {
        const datePart = key.replace(/^WEEK:/, "");
        return `WEEK:${DateTime.fromISO(datePart, { zone: tz }).minus({ weeks: 1 }).toFormat("yyyy-MM-dd")}`;
      }
      return DateTime.fromISO(key, { zone: tz }).minus({ days: 1 }).toFormat("yyyy-MM-dd");
    };

    let checkKey = isCompletedForCurrentPeriod
      ? currentWindow.key
      : stepBack(currentWindow.key);

    while (completedPeriodKeys.has(checkKey)) {
      currentStreak += 1;
      checkKey = stepBack(checkKey);
    }

    // Missed dates (for daily tracking, between startDt and yesterday)
    if (isDaily) {
      const startKey = getDailyPeriodWindow(startDt.toJSDate(), tz, resetHour).key;
      const yesterdayKey = DateTime.fromISO(currentWindow.key, { zone: tz })
        .minus({ days: 1 })
        .toFormat("yyyy-MM-dd");
      const capKey =
        endDt && endDt < nowDt
          ? getDailyPeriodWindow(endDt.toJSDate(), tz, resetHour).key
          : yesterdayKey;

      let cursor = startKey;
      let guard = 0;
      while (cursor <= capKey && guard < 1000) {
        if (!completedDailyKeys.has(cursor)) {
          missedDates.push(cursor);
        }
        cursor = nextDailyKey(cursor, tz);
        guard++;
      }
    }
  }

  // Progress & completion
  let currentProgress = 0;
  let isAchievementCompleted = false;

  if (rule.ruleType === "DAILY_STREAK") {
    isAchievementCompleted = longestStreak >= targetValue;
    currentProgress = isAchievementCompleted ? longestStreak : currentStreak;
  } else if (
    rule.ruleType === "WEEKLY_STREAK" ||
    rule.ruleType === "CONSECUTIVE_WEEKLY"
  ) {
    const reqPeriods = rule.requiredConsecutivePeriods ?? targetValue;
    isAchievementCompleted = longestStreak >= reqPeriods;
    currentProgress = isAchievementCompleted ? longestStreak : currentStreak;
  } else if (rule.ruleType === "ONE_TIME") {
    currentProgress = records.length > 0 ? 1 : 0;
    isAchievementCompleted = currentProgress >= 1;
  } else {
    // CUMULATIVE_COUNT, MILESTONE, FLEXIBLE_RECURRING
    currentProgress = records.length;
    isAchievementCompleted = currentProgress >= targetValue;
  }

  if (rule.earnedAt) {
    isAchievementCompleted = true;
    currentProgress = targetValue;
  }

  const progressPercentage = Math.min(
    100,
    Math.round((currentProgress / targetValue) * 100)
  );

  const isDue =
    !isAchievementCompleted &&
    !isDeadlinePassed &&
    (isDaily || isWeekly ? !isCompletedForCurrentPeriod : true);

  const nextDueAt = isAchievementCompleted
    ? null
    : isWeekly || isDaily
      ? isCompletedForCurrentPeriod
        ? currentWindow.endUtc
        : currentWindow.endUtc
      : endDt
        ? endDt.toUTC().toISO()
        : null;

  // Streak is ONLY at risk if user actually has an active streak > 0, hasn't completed the current period, and deadline hasn't passed
  const streakAtRisk =
    (isDaily || isWeekly) &&
    currentStreak > 0 &&
    !isCompletedForCurrentPeriod &&
    !isDeadlinePassed;

  // Reminder check
  const reminderEnabled = rule.reminderConfig?.enabled ?? true;
  const advanceHours = rule.reminderConfig?.advanceHours ?? 6;
  const hoursUntilPeriodEnd =
    (new Date(currentWindow.endUtc).getTime() - now.getTime()) / 3_600_000;
  const shouldSendReminder =
    reminderEnabled &&
    isDue &&
    (hoursUntilPeriodEnd <= advanceHours || streakAtRisk);

  // Next milestone
  const milestones = [1, 3, 7, 14, 21, 30, 45, 60, 90, 100, targetValue].filter(
    (m) => m <= targetValue
  );
  const nextMilestone =
    milestones.find((m) => m > currentProgress) ??
    (currentProgress < targetValue ? targetValue : null);

  return {
    isDue,
    isCompletedForCurrentPeriod:
      rule.ruleType === "ONE_TIME" || rule.ruleType === "CUMULATIVE_COUNT"
        ? isAchievementCompleted
        : isCompletedForCurrentPeriod,
    isAchievementCompleted,
    isDeadlinePassed,
    currentStreak,
    longestStreak,
    completedPeriodsCount: completedPeriodKeys.size,
    totalCompletions: records.length,
    currentProgress,
    targetValue,
    progressPercentage,
    nextDueAt,
    currentPeriodStart: currentWindow.startUtc,
    currentPeriodEnd: currentWindow.endUtc,
    nextMilestone,
    shouldSendReminder,
    streakAtRisk,
    missedDates,
    completedDates,
  };
}
