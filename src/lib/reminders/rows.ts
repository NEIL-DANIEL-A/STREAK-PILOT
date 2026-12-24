import type { ActivityRecord, ChallengeRule } from "@/lib/engine";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped database rows
type Row = Record<string, any>;

/** Badge rules from the stored rows, for the challenges given. */
export function rowsToRules(
  challenges: Row[],
  achievements: Row[],
  timezone: string
): ChallengeRule[] {
  const challengeMap = new Map(challenges.map((c) => [c.id, c]));
  return achievements
    .filter((a) => challengeMap.has(a.challenge_id) && a.rule_configuration?.badgeId)
    .map((a) => {
      const ch = challengeMap.get(a.challenge_id)!;
      return {
        id: a.id,
        challengeId: a.challenge_id,
        title: a.title,
        description: a.description,
        ruleType: a.rule_type,
        frequency: a.frequency,
        requiredActivity: a.required_activity,
        targetValue: a.target_value,
        startDate: ch.start_date,
        endDate: ch.end_date,
        timezone: ch.timezone || timezone,
        ...(a.rule_configuration || {}),
      };
    });
}

export function rowsToRecords(records: Row[]): ActivityRecord[] {
  return records.map((r) => ({
    id: r.id,
    achievementId: r.achievement_id,
    completedAt: r.completed_at,
    activityDate: r.activity_date,
    source: r.source_reference,
    idempotencyKey: r.idempotency_key,
  }));
}
