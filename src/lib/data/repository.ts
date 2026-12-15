"use client";

import { getBackendClient } from "@/lib/amplify/client";
import type { ActivityRecord, ChallengeRule, ChallengeWithRules } from "@/lib/engine";

export interface UserProfile {
  id: string;
  display_name: string;
  email: string;
  timezone: string;
  theme: "dark" | "light" | "system";
  onboarding_completed: boolean;
}

export async function fetchUserWorkspaceData(userId: string): Promise<{
  profile: UserProfile | null;
  challenges: ChallengeWithRules[];
  records: ActivityRecord[];
}> {
  const backend = getBackendClient();

  const [
    { data: profileData },
    { data: challengesData },
    { data: achievementsData },
    { data: recordsData },
  ] = await Promise.all([
    backend.from("profiles").select("*").eq("id", userId).maybeSingle(),
    backend.from("user_challenges").select("*").order("created_at", { ascending: false }),
    backend.from("achievements").select("*").order("created_at", { ascending: true }),
    backend.from("activity_records").select("*").order("completed_at", { ascending: false }),
  ]);

  const achByChallenge = new Map<string, ChallengeRule[]>();
  for (const a of achievementsData ?? []) {
    const ch = (challengesData ?? []).find((c) => c.id === a.challenge_id);
    const list = achByChallenge.get(a.challenge_id) ?? [];
    list.push({
      id: a.id,
      challengeId: a.challenge_id,
      title: a.title,
      description: a.description,
      ruleType: a.rule_type,
      frequency: a.frequency,
      requiredActivity: a.required_activity,
      targetValue: a.target_value,
      startDate: ch?.start_date ?? new Date().toISOString().slice(0, 10),
      endDate: ch?.end_date ?? null,
      timezone: ch?.timezone ?? "UTC",
      ...(a.rule_configuration || {}),
    });
    achByChallenge.set(a.challenge_id, list);
  }

  const challenges: ChallengeWithRules[] = (challengesData ?? []).map((c) => ({
    id: c.id,
    name: c.custom_name,
    status: c.status,
    rules: achByChallenge.get(c.id) ?? [],
  }));

  const records: ActivityRecord[] = (recordsData ?? []).map((r) => ({
    id: r.id,
    achievementId: r.achievement_id,
    completedAt: r.completed_at,
    activityDate: r.activity_date,
    source: r.source_reference,
    notes: r.notes,
    idempotencyKey: r.idempotency_key,
  }));

  return {
    profile: (profileData as UserProfile | null) ?? null,
    challenges,
    records,
  };
}
