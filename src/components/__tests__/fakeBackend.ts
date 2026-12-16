import { DateTime } from "luxon";
import { badgeRules, type ActivityRecord, type ChallengeWithRules } from "@/lib/engine";

/** An in-memory stand-in for the signed-in backend, holding a user part-way through. */
let challenges: ChallengeWithRules[] = [];
let records: ActivityRecord[] = [];
let nextId = 0;

export function resetFakeBackend() {
  const now = DateTime.utc();
  const startDate = now.minus({ days: 30 }).toFormat("yyyy-MM-dd");
  challenges = [
    {
      id: "chal",
      name: "AWS Builder Center Student Rewards",
      status: "active",
      rules: badgeRules().map((r) => ({
        ...r,
        id: r.badgeId!,
        challengeId: "chal",
        startDate,
        setupAt: startDate,
        earnedAt: null,
      })),
    },
  ];
  // A 27-day visit streak ending yesterday, so today's visit is still to do.
  records = Array.from({ length: 27 }, (_, i) => ({
    id: `visit-${i}`,
    achievementId: "visit-7",
    completedAt: now.minus({ days: i + 1 }).set({ hour: 10 }).toISO()!,
    source: "manual",
  }));
}

export const fetchWorkspace = async () => ({
  profile: {
    id: "user-1",
    display_name: "Test User",
    email: "user@example.test",
    timezone: "UTC",
    theme: "dark" as const,
    onboarding_completed: true,
  },
  challenges: structuredClone(challenges),
  records: [...records],
  reminderPreferences: null,
});

const ok = Promise.resolve({ error: null });

const from = (table: string) => ({
  insert: (row: { achievement_id: string; completed_at: string }) => {
    records.unshift({
      id: `new-${nextId++}`,
      achievementId: row.achievement_id,
      completedAt: row.completed_at,
      source: "manual",
    });
    return ok;
  },
  upsert: () => ok,
  update: (values: { rule_configuration?: object }) => ({
    eq: (_column: string, id: string) => {
      const rule = challenges.flatMap((c) => c.rules).find((r) => r.id === id);
      if (table === "achievements" && rule) Object.assign(rule, values.rule_configuration);
      return ok;
    },
  }),
  delete: () => ({
    eq: (_column: string, id: string) => {
      records = records.filter((r) => r.id !== id);
      return ok;
    },
  }),
});

export const clientMock = {
  isBackendConfigured: () => true,
  getBackendClient: () => ({
    auth: {
      getSession: async () => ({
        data: { session: { user: { id: "user-1", email: "user@example.test" } } },
        error: null,
      }),
    },
    from,
  }),
};
