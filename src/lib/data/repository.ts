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

export interface ReminderPrefs {
  enabled: boolean;
  timezone: string;
  dailyMorningHour: number;
  dailyEveningHour: number;
  emailEnabled: boolean;
  /** Local hour for push reminders; null is automatic. */
  pushHour: number | null;
  quietHoursEnabled: boolean;
  quietStartHour: number;
  quietEndHour: number;
  advanceHours: number;
}

export const DEFAULT_REMINDER_PREFS: ReminderPrefs = {
  enabled: true,
  timezone: "UTC",
  dailyMorningHour: 9,
  dailyEveningHour: 20,
  emailEnabled: true,
  pushHour: null,
  quietHoursEnabled: true,
  quietStartHour: 22,
  quietEndHour: 7,
  advanceHours: 6,
};

export async function fetchUserWorkspaceData(userId: string): Promise<{
  profile: UserProfile | null;
  challenges: ChallengeWithRules[];
  records: ActivityRecord[];
  reminderPreferences: ReminderPrefs | null;
}> {
  const backend = getBackendClient();

  const [
    { data: profileData },
    { data: challengesData, error: challengesError },
    { data: achievementsData, error: achievementsError },
    { data: recordsData },
    { data: prefsData },
  ] = await Promise.all([
    backend.from("profiles").select("*").eq("id", userId).maybeSingle(),
    backend.from("user_challenges").select("*").order("created_at", { ascending: false }),
    backend.from("achievements").select("*").order("created_at", { ascending: true }),
    backend.from("activity_records").select("*").order("completed_at", { ascending: false }),
    backend.from("reminder_preferences").select("*").eq("user_id", userId).maybeSingle(),
  ]);
  // An empty list after a failed read would look like a new user and start a second tracker.
  if (challengesError || achievementsError) throw new Error("Could not load your badges");

  const achByChallenge = new Map<string, ChallengeRule[]>();
  for (const a of achievementsData ?? []) {
    if (!a.rule_configuration?.badgeId) continue;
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

  const challenges: ChallengeWithRules[] = (challengesData ?? [])
    .filter((c) => achByChallenge.has(c.id))
    .map((c) => ({
    id: c.id,
    name: c.custom_name,
    status: c.status,
    rules: achByChallenge.get(c.id) ?? [],
  }));

  const prefs = prefsData
    ? {
        enabled: Boolean(prefsData.enabled),
        timezone: prefsData.timezone || "UTC",
        dailyMorningHour: prefsData.daily_preferences?.morningHour ?? 9,
        dailyEveningHour: prefsData.daily_preferences?.eveningHour ?? 20,
        emailEnabled: prefsData.daily_preferences?.emailEnabled ?? true,
        pushHour: prefsData.daily_preferences?.pushHour ?? null,
        quietHoursEnabled: prefsData.quiet_hours?.enabled ?? true,
        quietStartHour: prefsData.quiet_hours?.startHour ?? 22,
        quietEndHour: prefsData.quiet_hours?.endHour ?? 7,
        advanceHours: prefsData.advance_reminder_settings?.advanceHours ?? 6,
      }
    : null;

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
    reminderPreferences: prefs,
  };
}
