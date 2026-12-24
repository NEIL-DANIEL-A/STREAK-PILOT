import { describe, expect, it } from "vitest";
import { computePendingReminders, testReminder } from "../scheduler";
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
      pushHours: [20],
    };

    const now = new Date("2026-12-15T20:00:00Z"); // 4h before reset, streak at risk
    const first = computePendingReminders(profile, [baseRule], records, new Set(), now);
    expect(first).toHaveLength(1);
    expect(first[0].urgency).toBe("critical");

    const sentKeys = new Set([first[0].idempotencyKey]);
    const second = computePendingReminders(profile, [baseRule], records, sentKeys, now);
    expect(second).toHaveLength(0);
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

describe("chosen times for weekly tasks", () => {
  const weekly: ChallengeRule[] = badgeRules()
    .filter((r) => r.requiredActivity === "poll_vote" && r.frequency === "weekly")
    .slice(0, 1)
    .map((r) => ({ ...r, id: "p", challengeId: "c", startDate: "2026-01-01" }));
  const at = (now: string, sent = new Set<string>()) =>
    computePendingReminders(
      { userId: "u", enabled: true, timezone: "Asia/Kolkata", pushHours: [9] },
      weekly,
      [],
      sent,
      new Date(now)
    );

  it("sends at the chosen time every day of the week", () => {
    expect(weekly).toHaveLength(1);
    // Monday and Tuesday 09:00 in India.
    const monday = at("2026-12-21T03:30:00Z");
    expect(monday).toHaveLength(1);
    const sent = new Set([monday[0].idempotencyKey]);
    expect(at("2026-12-21T03:45:00Z", sent)).toHaveLength(0);
    expect(at("2026-12-22T03:30:00Z", sent)).toHaveLength(1);
  });
});

describe("with no times chosen", () => {
  const all: ChallengeRule[] = badgeRules().map((r) => ({
    ...r,
    id: r.badgeId!,
    challengeId: "c",
    startDate: "2026-12-01",
  }));
  const at = (now: string, sent = new Set<string>()) =>
    computePendingReminders(
      { userId: "u", enabled: true, timezone: "Asia/Kolkata", pushHours: [] },
      all,
      [],
      sent,
      new Date(now)
    );

  it("sends one summary of the unticked tasks from noon, once a day", () => {
    // 11:45 and 12:00 in India.
    expect(at("2026-12-21T06:15:00Z")).toHaveLength(0);
    const noon = at("2026-12-21T06:30:00Z");
    expect(noon).toHaveLength(1);
    expect(noon[0].title).toBe("5 tasks left today");
    expect(noon[0].body).toBe(
      "Visit, wish vote, article, like, poll vote. Next reset Tue 5:30 AM."
    );
    const sent = new Set([noon[0].idempotencyKey]);
    expect(at("2026-12-21T12:00:00Z", sent)).toHaveLength(0);
    expect(at("2026-12-22T06:30:00Z", sent)).toHaveLength(1);
  });
});

describe("reminder text", () => {
  const visits = badgeRules()
    .filter((r) => r.requiredActivity === "visit")
    .map((r) => ({ ...r, id: r.badgeId!, challengeId: "c", startDate: "2026-01-01" }));
  /** The visit reminder for someone whose streak reached `streak` days yesterday. */
  const visitReminder = (streak: number, now = "2026-12-17T14:30:00Z") =>
    computePendingReminders(
      { userId: "u", enabled: true, timezone: "Asia/Kolkata", pushHours: [20] },
      visits.map((r) => ({
        ...r,
        baseline: streak ? { count: streak, asOf: "2026-12-16" } : null,
      })),
      [],
      new Set(),
      new Date(now)
    )[0];

  it("says what keeps the streak, how far along it is and by when", () => {
    expect(visitReminder(12)).toMatchObject({
      title: "Visit Builder Center",
      body: "Keep your 12-day streak. Day 13 of 30, by Fri 5:30 AM.",
    });
  });

  it("names the badge on the last day", () => {
    expect(visitReminder(6)).toMatchObject({
      body: "Earns your 7-Day Visit Streak badge. Last day, by Fri 5:30 AM.",
    });
  });

  it("invites a new streak when there is none", () => {
    expect(visitReminder(0).body).toBe("Start a new streak. Day 1 of 7, by Fri 5:30 AM.");
  });

  it("marks the last two hours", () => {
    expect(visitReminder(12, "2026-12-17T22:30:00Z").title).toBe("Last call: Visit Builder Center");
  });
});

describe("the test notification", () => {
  const now = new Date("2026-12-17T14:30:00Z");
  /** Visits at `days` and likes at 3, both counted up to `asOf`. */
  const test = (days: number, asOf: string) =>
    testReminder(
      badgeRules()
        .filter((r) => r.requiredActivity === "visit" || r.requiredActivity === "like")
        .map((r) => ({
          ...r,
          id: r.badgeId!,
          challengeId: "c",
          startDate: "2026-01-01",
          baseline: { count: r.requiredActivity === "visit" ? days : 3, asOf },
        })),
      [],
      "Asia/Kolkata",
      now
    );

  it("shows the longest real streak", () => {
    expect(test(12, "2026-12-16")).toEqual({
      title: "Test: Visit Builder Center",
      body: "Keep your 12-day streak. Day 13 of 30, by Fri 5:30 AM.",
    });
    expect(test(1, "2026-12-16").body).toContain("Keep your 3-day streak.");
  });

  it("says so when the streak is already ticked today", () => {
    expect(test(13, "2026-12-17").body).toBe("Done for today. Your streak is at day 13 of 30.");
  });

  it("still works with nothing to remind about", () => {
    expect(testReminder([], [], "UTC", now).title).toBe("Test: notifications are on");
  });
});
