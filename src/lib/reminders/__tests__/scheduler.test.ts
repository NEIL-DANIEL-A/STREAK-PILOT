import { describe, expect, it } from "vitest";
import { computePendingReminders, isWithinQuietHours } from "../scheduler";
import { badgeRules, type ActivityRecord, type ChallengeRule } from "@/lib/engine";

describe("Smart Reminder Engine", () => {
  const baseRule: ChallengeRule = {
    id: "ach-1",
    challengeId: "chal-1",
    title: "Daily Login",
    ruleType: "DAILY_STREAK",
    frequency: "daily",
    requiredActivity: "daily_login",
    targetValue: 30,
    startDate: "2026-12-01",
    timezone: "UTC",
    reminderConfig: { enabled: true, advanceHours: 6 },
  };

  it("respects overnight quiet hours in user timezone", () => {
    const quiet = { enabled: true, startHour: 22, endHour: 7 };
    // 23:00 UTC -> inside quiet hours
    expect(isWithinQuietHours(new Date("2026-12-15T23:00:00Z"), "UTC", quiet)).toBe(true);
    // 06:30 UTC -> inside quiet hours
    expect(isWithinQuietHours(new Date("2026-12-16T06:30:00Z"), "UTC", quiet)).toBe(true);
    // 14:00 UTC -> outside quiet hours
    expect(isWithinQuietHours(new Date("2026-12-15T14:00:00Z"), "UTC", quiet)).toBe(false);
  });

  it("prevents duplicate notifications using idempotency keys", () => {
    const records: ActivityRecord[] = [
      {
        id: "r1",
        achievementId: "ach-1",
        completedAt: "2026-12-14T10:00:00Z",
        source: "manual",
      },
    ];

    const profile = {
      userId: "user-1",
      enabled: true,
      timezone: "UTC",
      quietHours: { enabled: false, startHour: 22, endHour: 7 },
      advanceHours: 6,
    };

    const now = new Date("2026-12-15T20:00:00Z"); // 4h before reset, streak at risk
    const first = computePendingReminders(profile, [baseRule], records, new Set(), now);
    expect(first.candidates).toHaveLength(1);
    expect(first.candidates[0].urgency).toBe("critical");

    const sentKeys = new Set([first.candidates[0].idempotencyKey]);
    const second = computePendingReminders(profile, [baseRule], records, sentKeys, now);
    expect(second.candidates).toHaveLength(0);
  });

  it("skips reminders when quiet hours are active", () => {
    const profile = {
      userId: "user-1",
      enabled: true,
      timezone: "UTC",
      quietHours: { enabled: true, startHour: 22, endHour: 7 },
      advanceHours: 6,
    };
    const res = computePendingReminders(
      profile,
      [baseRule],
      [],
      new Set(),
      new Date("2026-12-15T23:30:00Z")
    );
    expect(res.skippedQuietHours).toBe(true);
    expect(res.candidates).toHaveLength(0);
  });
});

const rules: ChallengeRule[] = badgeRules()
  .filter((r) => r.badgeId === "visit-7")
  .map((r) => ({ ...r, id: "v", challengeId: "c", startDate: "2026-01-01" }));

const run = (at: string, pushHours: number[], sent = new Set<string>(), quiet = false) =>
  computePendingReminders(
    {
      userId: "u",
      enabled: true,
      timezone: "UTC",
      quietHours: { enabled: quiet, startHour: 22, endHour: 7 },
      advanceHours: 6,
      pushHours,
    },
    rules,
    [],
    sent,
    new Date(at)
  ).candidates;

describe("chosen reminder times", () => {
  it("waits for the first chosen hour", () => {
    expect(run("2026-03-02T08:59:00Z", [9, 18])).toHaveLength(0);
    expect(run("2026-03-02T09:00:00Z", [9, 18])).toHaveLength(1);
  });

  it("sends once for each chosen hour", () => {
    const sent = new Set([run("2026-03-02T09:00:00Z", [9, 18])[0].idempotencyKey]);
    expect(run("2026-03-02T17:45:00Z", [9, 18], sent)).toHaveLength(0);
    expect(run("2026-03-02T18:00:00Z", [9, 18], sent)).toHaveLength(1);
    expect(run("2026-03-02T23:00:00Z", [9], sent)).toHaveLength(0);
  });

  it("sends a chosen time even overnight", () => {
    expect(run("2026-03-02T23:00:00Z", [23], new Set(), true)).toHaveLength(1);
  });
});
