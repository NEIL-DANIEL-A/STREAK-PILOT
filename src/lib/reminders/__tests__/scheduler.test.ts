import { describe, expect, it } from "vitest";
import { computePendingReminders } from "../scheduler";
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
      advanceHours: 6,
    };

    const now = new Date("2026-12-15T20:00:00Z"); // 4h before reset, streak at risk
    const first = computePendingReminders(profile, [baseRule], records, new Set(), now);
    expect(first).toHaveLength(1);
    expect(first[0].urgency).toBe("critical");

    const sentKeys = new Set([first[0].idempotencyKey]);
    const second = computePendingReminders(profile, [baseRule], records, sentKeys, now);
    expect(second).toHaveLength(0);
  });

  it("sends automatic reminders overnight", () => {
    const profile = { userId: "user-1", enabled: true, timezone: "UTC", advanceHours: 6 };
    const res = computePendingReminders(
      profile,
      [baseRule],
      [],
      new Set(),
      new Date("2026-12-15T23:30:00Z")
    );
    expect(res).toHaveLength(1);
    expect(res[0].title).toMatch(/^Last call/);
  });
});

const rules: ChallengeRule[] = badgeRules()
  .filter((r) => r.badgeId === "visit-7")
  .map((r) => ({ ...r, id: "v", challengeId: "c", startDate: "2026-01-01" }));

const run = (at: string, pushHours: number[], sent = new Set<string>()) =>
  computePendingReminders(
    {
      userId: "u",
      enabled: true,
      timezone: "UTC",
      advanceHours: 6,
      pushHours,
    },
    rules,
    [],
    sent,
    new Date(at)
  );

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
    expect(run("2026-03-02T23:00:00Z", [23])).toHaveLength(1);
  });
});
