import { describe, expect, it } from "vitest";
import { computePendingReminders } from "@/lib/reminders/scheduler";
import {
  activeTierRules,
  BADGES,
  badgeRules,
  brokenStreaks,
  checkInPatch,
  needsCheckIn,
  completionKey,
  evaluateRule,
  expandBadgeRecords,
  rewardSummary,
  type ActivityRecord,
  type ChallengeRule,
} from "../index";

const rules: ChallengeRule[] = badgeRules().map((r) => ({
  ...r,
  id: r.badgeId!,
  challengeId: "c",
  startDate: "2026-12-01",
}));
const byId = (id: string) => rules.find((r) => r.id === id)!;
const record = (achievementId: string, completedAt: string): ActivityRecord => ({
  id: `${achievementId}-${completedAt}`,
  achievementId,
  completedAt,
  source: "manual",
});
const now = new Date("2026-12-16T10:00:00Z");

describe("Builder Center badges", () => {
  it("has 21 uniquely identified badges", () => {
    expect(BADGES).toHaveLength(21);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(21);
  });

  it("counts one check-in toward every badge sharing the activity", () => {
    const expanded = expandBadgeRecords(rules, [record("visit-7", "2026-12-16T08:00:00Z")]);
    for (const id of ["visit-7", "visit-30", "visit-45", "visit-90"]) {
      expect(evaluateRule(byId(id), expanded, now).currentStreak).toBe(1);
    }
    expect(evaluateRule(byId("like-7"), expanded, now).currentStreak).toBe(0);
  });

  it("carries over an existing streak and moves on to the next tier", () => {
    const carried = rules.map((r) =>
      r.requiredActivity === "visit" ? { ...r, baseline: { count: 40, asOf: "2026-12-15" } } : r
    );
    const expanded = expandBadgeRecords(carried, []);
    const visit45 = evaluateRule(carried.find((r) => r.id === "visit-45")!, expanded, now);
    expect(visit45.currentStreak).toBe(40);
    expect(visit45.streakAtRisk).toBe(true);
    const active = activeTierRules(carried, expanded, now).map((r) => r.id);
    expect(active).toContain("visit-45");
    expect(active).not.toContain("visit-7");
    expect(active).not.toContain("visit-90");
  });

  it("does not show a broken streak as progress", () => {
    const records = [
      record("visit-30", "2026-12-10T08:00:00Z"),
      record("visit-30", "2026-12-11T08:00:00Z"),
    ];
    expect(evaluateRule(byId("visit-30"), records, now).currentProgress).toBe(0);
  });

  it("counts earned badges and estimates the earliest reward date", () => {
    const earned = rules.map((r) =>
      ["hello-world", "photo-finisher"].includes(r.id) ? { ...r, earnedAt: "2026-12-01" } : r
    );
    const summary = rewardSummary(earned, [], now);
    expect(summary.earned).toBe(2);
    // Four more one-off or count badges can be done today; the fifth needs a 4-week or 7-day run.
    expect(summary.tiers[0]).toMatchObject({ reached: false, earliestDate: "2026-12-16" });
    expect(summary.tiers[2].earliestDate).toBeNull();
  });

  it("gives a streak one key per UTC day and lets article reads repeat", () => {
    const morning = new Date("2026-12-16T01:00:00Z");
    const night = new Date("2026-12-16T23:00:00Z");
    expect(completionKey("a", byId("visit-7"), morning)).toBe(
      completionKey("a", byId("visit-7"), night)
    );
    expect(completionKey("a", byId("read-10"), morning)).not.toBe(
      completionKey("a", byId("read-10"), night)
    );
  });

  it("sends a last call before quiet hours when the UTC reset falls inside them", () => {
    const profile = {
      userId: "u",
      enabled: true,
      timezone: "Asia/Kolkata",
      quietHours: { enabled: true, startHour: 22, endHour: 7 },
      advanceHours: 6,
    };
    // 21:00 in India; the reset is 05:30 the next morning, during quiet hours.
    const evening = new Date("2026-12-16T15:30:00Z");
    const { candidates } = computePendingReminders(profile, rules, [], new Set(), evening);
    const visit = candidates.find((c) => c.title.includes("Visit Builder Center"))!;
    expect(visit.title).toMatch(/^Last call/);
    expect(visit.body).toContain("5:30 AM");
    expect(candidates.filter((c) => c.title.includes("Visit"))).toHaveLength(1);
  });
});

describe("first-time check-in and missed days", () => {
  const now = new Date("2026-12-16T10:00:00Z");
  const rules = () =>
    badgeRules().map((r) => ({
      ...r,
      id: `r-${r.badgeId}`,
      challengeId: "c",
      startDate: "2026-12-16",
    }));
  const answer = (counts: Record<string, number>, earned: string[] = []) => {
    const answers = { counts, doneNow: {}, earned: new Set(earned) };
    return rules().map((r) => ({ ...r, ...checkInPatch(r, answers, [], now) }));
  };

  it("asks until every badge is answered", () => {
    expect(needsCheckIn(rules())).toBe(true);
    expect(needsCheckIn(answer({}))).toBe(false);
  });

  it("starts from the entered streak and restarts if a day is not ticked", () => {
    const saved = answer({ visit: 12 }, ["hello-world"]);
    const records = expandBadgeRecords(saved, []);
    const visit30 = saved.find((r) => r.badgeId === "visit-30")!;

    expect(evaluateRule(visit30, records, now).currentStreak).toBe(12);
    expect(saved.find((r) => r.badgeId === "visit-7")!.earnedAt).toBeTruthy();
    expect(saved.find((r) => r.badgeId === "hello-world")!.earnedAt).toBeTruthy();
    expect(brokenStreaks(saved, records, now)).toEqual([]);

    const later = new Date("2026-12-17T10:00:00Z");
    expect(evaluateRule(visit30, records, later).currentStreak).toBe(0);
    expect(brokenStreaks(saved, records, later).map((b) => [b.rule.badgeId, b.lost])).toEqual([
      ["visit-30", 12],
    ]);
  });
});
