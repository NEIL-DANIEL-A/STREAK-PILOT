import { describe, expect, it } from "vitest";
import {
  evaluateRule,
  getDailyPeriodWindow,
  getWeeklyPeriodWindow,
  prioritizeTasks,
  type ActivityRecord,
  type ChallengeRule,
} from "../index";

function makeRule(overrides: Partial<ChallengeRule> = {}): ChallengeRule {
  return {
    id: "rule-1",
    challengeId: "chal-1",
    title: "Daily Login",
    ruleType: "DAILY_STREAK",
    frequency: "daily",
    requiredActivity: "daily_login",
    targetValue: 30,
    startDate: "2026-12-01",
    timezone: "UTC",
    dailyResetHour: 0,
    weekStartDay: 1,
    ...overrides,
  };
}

function makeRecord(
  completedAt: string,
  overrides: Partial<ActivityRecord> = {}
): ActivityRecord {
  return {
    id: `rec-${completedAt}`,
    achievementId: "rule-1",
    completedAt,
    source: "manual",
    ...overrides,
  };
}

describe("Challenge Rule Engine - Timezone & Boundaries", () => {
  it("handles UTC reset boundary accurately", () => {
    const beforeMidnight = getDailyPeriodWindow("2026-12-15T23:59:59Z", "UTC");
    const afterMidnight = getDailyPeriodWindow("2026-12-16T00:00:01Z", "UTC");

    expect(beforeMidnight.key).toBe("2026-12-15");
    expect(afterMidnight.key).toBe("2026-12-16");
  });

  it("handles Asia/Kolkata (IST +05:30) without confusing UTC midnight", () => {
    // 2026-12-15T19:00:00Z is 2026-12-16T00:30:00+05:30 in IST
    const istWindow = getDailyPeriodWindow("2026-12-15T19:00:00Z", "Asia/Kolkata");
    const utcWindow = getDailyPeriodWindow("2026-12-15T19:00:00Z", "UTC");

    expect(istWindow.key).toBe("2026-12-16");
    expect(utcWindow.key).toBe("2026-12-15");
  });

  it("handles Daylight Saving Time spring-forward and fall-back in America/New_York", () => {
    // 2026-03-08 is US DST spring forward (EST -05 -> EDT -04)
    const springWin = getDailyPeriodWindow("2026-03-08T12:00:00Z", "America/New_York");
    const durationHoursSpring =
      (new Date(springWin.endUtc).getTime() - new Date(springWin.startUtc).getTime()) /
      3_600_000;
    expect(springWin.key).toBe("2026-03-08");
    expect(durationHoursSpring).toBe(23);

    // 2026-11-01 is US DST fall back (EDT -04 -> EST -05)
    const fallWin = getDailyPeriodWindow("2026-11-01T12:00:00Z", "America/New_York");
    const durationHoursFall =
      (new Date(fallWin.endUtc).getTime() - new Date(fallWin.startUtc).getTime()) /
      3_600_000;
    expect(fallWin.key).toBe("2026-11-01");
    expect(durationHoursFall).toBe(25);
  });

  it("handles weekly reset boundaries (Monday start)", () => {
    // 2026-12-13 is Sunday, 2026-12-14 is Monday
    const sunday = getWeeklyPeriodWindow("2026-12-13T23:30:00Z", "UTC", 1);
    const monday = getWeeklyPeriodWindow("2026-12-14T00:30:00Z", "UTC", 1);

    expect(sunday.key).toBe("WEEK:2026-12-07");
    expect(monday.key).toBe("WEEK:2026-12-14");
  });

  it("handles month boundaries and leap years (Feb 29, 2024)", () => {
    const rule = makeRule({ startDate: "2024-02-27" });
    const records = [
      makeRecord("2024-02-28T10:00:00Z"),
      makeRecord("2024-02-29T10:00:00Z"),
      makeRecord("2024-03-01T10:00:00Z"),
    ];
    const evalRes = evaluateRule(rule, records, new Date("2024-03-01T15:00:00Z"));
    expect(evalRes.currentStreak).toBe(3);
    expect(evalRes.longestStreak).toBe(3);
    expect(evalRes.missedDates).toEqual(["2024-02-27"]);
  });
});

describe("Challenge Rule Engine - Streaks, Duplicates, and Late Events", () => {
  it("calculates consecutive daily streak and resets on missed day", () => {
    const rule = makeRule({ startDate: "2026-12-10" });
    const records = [
      makeRecord("2026-12-10T08:00:00Z"),
      makeRecord("2026-12-11T09:00:00Z"),
      // missed Dec 12
      makeRecord("2026-12-13T10:00:00Z"),
      makeRecord("2026-12-14T11:00:00Z"),
    ];

    const res = evaluateRule(rule, records, new Date("2026-12-15T12:00:00Z"));
    expect(res.currentStreak).toBe(2); // Dec 13 & 14; Dec 15 still open
    expect(res.longestStreak).toBe(2);
    expect(res.missedDates).toEqual(["2026-12-12"]);
    expect(res.isCompletedForCurrentPeriod).toBe(false);
    expect(res.streakAtRisk).toBe(true);
  });

  it("deduplicates duplicate check-ins on the same day and by idempotencyKey", () => {
    const rule = makeRule({ startDate: "2026-12-14" });
    const records = [
      makeRecord("2026-12-14T08:00:00Z", { id: "1", idempotencyKey: "k1" }),
      makeRecord("2026-12-14T08:00:00Z", { id: "2", idempotencyKey: "k1" }), // duplicate key
      makeRecord("2026-12-14T20:00:00Z", { id: "3" }), // same day
    ];

    const res = evaluateRule(rule, records, new Date("2026-12-14T21:00:00Z"));
    expect(res.currentStreak).toBe(1);
    expect(res.isCompletedForCurrentPeriod).toBe(true);
    expect(res.streakAtRisk).toBe(false);
  });

  it("tracks consecutive weekly streaks properly", () => {
    const rule = makeRule({
      ruleType: "CONSECUTIVE_WEEKLY",
      frequency: "weekly",
      targetValue: 4,
      requiredConsecutivePeriods: 4,
      startDate: "2026-11-23",
    });
    const records = [
      makeRecord("2026-11-25T10:00:00Z"), // week of Nov 23
      makeRecord("2026-12-02T10:00:00Z"), // week of Nov 30
      makeRecord("2026-12-10T10:00:00Z"), // week of Dec 7
      makeRecord("2026-12-15T10:00:00Z"), // week of Dec 14
    ];

    const res = evaluateRule(rule, records, new Date("2026-12-15T12:00:00Z"));
    expect(res.currentStreak).toBe(4);
    expect(res.isAchievementCompleted).toBe(true);
  });

  it("does not falsely claim streakAtRisk when currentStreak is 0", () => {
    const rule = makeRule({ startDate: "2026-12-15" });
    const res = evaluateRule(rule, [], new Date("2026-12-15T22:00:00Z"));
    expect(res.currentStreak).toBe(0);
    expect(res.streakAtRisk).toBe(false);
    expect(res.isDue).toBe(true);
  });

  it("handles cumulative count and one-time rules", () => {
    const cumRule = makeRule({
      id: "cum-1",
      ruleType: "CUMULATIVE_COUNT",
      frequency: "flexible",
      targetValue: 3,
    });
    const records = [
      makeRecord("2026-12-14T10:00:00Z", { id: "a", achievementId: "cum-1" }),
      makeRecord("2026-12-14T11:00:00Z", { id: "b", achievementId: "cum-1" }),
    ];
    const res = evaluateRule(cumRule, records, new Date("2026-12-15T10:00:00Z"));
    expect(res.currentProgress).toBe(2);
    expect(res.progressPercentage).toBe(67);
    expect(res.isAchievementCompleted).toBe(false);
    expect(res.nextMilestone).toBe(3);
  });
});

describe("Deterministic Task Prioritizer", () => {
  it("ranks urgent streak-at-risk tasks higher than completed or low-urgency tasks", () => {
    const ruleUrgent = makeRule({
      id: "r-urgent",
      title: "Daily Login",
      startDate: "2026-12-13",
    });
    const ruleDone = makeRule({
      id: "r-done",
      title: "Daily Like",
      startDate: "2026-12-13",
    });

    const records: ActivityRecord[] = [
      makeRecord("2026-12-14T10:00:00Z", { id: "u1", achievementId: "r-urgent" }),
      makeRecord("2026-12-15T10:00:00Z", { id: "d1", achievementId: "r-done" }),
    ];

    const prioritized = prioritizeTasks(
      [{ id: "c1", name: "AWS Student Rewards", status: "active", rules: [ruleDone, ruleUrgent] }],
      records,
      new Date("2026-12-15T22:00:00Z") // 2 hours before UTC midnight
    );

    expect(prioritized[0].achievementId).toBe("r-urgent");
    expect(prioritized[0].priority).toBe("critical");
    expect(prioritized[0].streakAtRisk).toBe(true);
    expect(prioritized[1].achievementId).toBe("r-done");
    expect(prioritized[1].isCompleted).toBe(true);
  });
});
