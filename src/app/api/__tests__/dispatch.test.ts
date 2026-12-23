// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { badgeRules } from "@/lib/engine";

const push = vi.fn();
vi.mock("@/lib/reminders/webpush", () => ({ sendWebPushNotification: () => push() }));

type Row = Record<string, unknown>;
let tables: Record<string, Row[]>;
let broken: string | null;

/** Just enough of the query builder for the dispatcher. */
const from = (table: string) => {
  const rows = () =>
    broken === table
      ? { data: null, error: { message: "read failed" } }
      : { data: [...tables[table]], error: null };
  const query = {
    select: () => query,
    eq: () => query,
    gte: () => query,
    update: () => query,
    then: (resolve: (v: unknown) => unknown) => resolve(rows()),
    upsert: async (row: Row) => {
      tables[table] = tables[table].filter((r) => r.idempotency_key !== row.idempotency_key);
      tables[table].push(row);
      return { error: null };
    },
  };
  return query;
};

vi.mock("@/lib/amplify/server", () => ({
  createServiceRoleClient: () => ({ from }),
  createAuthAdminClient: () => ({}),
}));

import { POST } from "../reminders/dispatch/route";

const run = async () =>
  (
    await POST(
      new NextRequest("http://localhost/api/reminders/dispatch", {
        method: "POST",
        headers: { authorization: "Bearer s" },
      })
    )
  ).json();

describe("reminder dispatch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T22:00:00Z"));
    vi.stubEnv("REMINDER_WORKER_SECRET", "s");
    broken = null;
    push.mockReset().mockResolvedValue({ success: true, expired: false });
    const visit = badgeRules().find((r) => r.badgeId === "visit-7")!;
    tables = {
      reminder_preferences: [
        { user_id: "u", enabled: true, timezone: "UTC", daily_preferences: { emailEnabled: false } },
      ],
      user_challenges: [{ id: "c", status: "active", start_date: "2026-12-01", timezone: "UTC" }],
      achievements: [
        {
          id: "v",
          challenge_id: "c",
          title: visit.title,
          rule_type: visit.ruleType,
          frequency: visit.frequency,
          required_activity: visit.requiredActivity,
          target_value: visit.targetValue,
          rule_configuration: visit,
        },
      ],
      activity_records: [],
      notification_logs: [],
      push_subscriptions: [{ id: "s", endpoint: "e", public_key: "p", auth_key: "a" }],
    };
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("sends a due push once", async () => {
    expect((await run()).totalSent).toBe(1);
    expect((await run()).totalSent).toBe(0);
  });

  it("tries a failed push again on the next run", async () => {
    push.mockResolvedValueOnce({ success: false, expired: false, error: "503" });
    expect((await run()).totalSent).toBe(0);
    expect((await run()).totalSent).toBe(1);
    expect(tables.notification_logs.map((l) => l.delivery_status)).toEqual(["sent"]);
  });

  it("sends nothing to a user whose data cannot be read", async () => {
    broken = "notification_logs";
    expect((await run()).totalReadFailed).toBe(1);
    expect(push).not.toHaveBeenCalled();
  });
});
