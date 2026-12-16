import { describe, expect, it } from "vitest";
import { badgeRules } from "@/lib/engine";
import { eveningEmailTasks } from "../email";

const rules = badgeRules().map((r) => ({
  ...r,
  id: `r-${r.badgeId}`,
  challengeId: "c",
  startDate: "2026-12-01",
}));
const at = (now: string, lastSeenAt: string | null = null, timezone = "Asia/Kolkata") =>
  eveningEmailTasks({
    now: new Date(now),
    lastSeenAt,
    timezone,
    eveningHour: 20,
    quietHours: { enabled: true, startHour: 22, endHour: 7 },
    rules,
    records: [],
  });

describe("evening email", () => {
  // Wednesday 16 Dec; 20:00 in India is 14:30 UTC.
  it("waits for the evening", () => {
    expect(at("2026-12-16T13:00:00Z")).toBeNull();
    expect(at("2026-12-16T14:45:00Z")).toEqual(["Visit Builder Center", "Like one piece of content"]);
  });

  it("skips anyone who opened the app today, and quiet hours", () => {
    expect(at("2026-12-16T14:45:00Z", "2026-12-16T04:00:00Z")).toBeNull();
    expect(at("2026-12-16T14:45:00Z", "2026-12-15T20:00:00Z")).not.toBeNull();
    expect(at("2026-12-16T17:00:00Z")).toBeNull();
  });

  it("goes out before the reset when that comes before the local evening", () => {
    // In New York the UTC day ends at 7 PM, before 8 PM.
    expect(at("2026-12-16T21:30:00Z", null, "America/New_York")).not.toBeNull();
  });
});
