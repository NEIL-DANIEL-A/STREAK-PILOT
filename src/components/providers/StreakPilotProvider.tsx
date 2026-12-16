"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getBackendClient, isBackendConfigured } from "@/lib/amplify/client";
import { createDemoDataset, type DemoDataset } from "@/lib/data/demo";
import { fetchUserWorkspaceData, type UserProfile } from "@/lib/data/repository";
import {
  BADGE_TEMPLATE_ID,
  CHALLENGE_TEMPLATES,
  completionKey,
  expandBadgeRecords,
  toRuleConfiguration,
  type ActivityRecord,
  type ChallengeRule,
  type ChallengeWithRules,
} from "@/lib/engine";
import { registerServiceWorker } from "@/lib/pwa/pushClient";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
}

type RulePatch = Pick<ChallengeRule, "earnedAt" | "baseline" | "setupAt">;

interface StreakPilotContextValue {
  loading: boolean;
  user: AuthUser | null;
  profile: UserProfile | null;
  isDemoMode: boolean;
  backendReachable: boolean;
  theme: "dark" | "light";
  setTheme: (theme: "dark" | "light") => void;
  challenges: ChallengeWithRules[];
  records: ActivityRecord[];
  reminderPrefs: DemoDataset["reminderPreferences"];
  canInstallPwa: boolean;
  promptPwaInstall: () => Promise<void>;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  resetDemoData: () => void;
  refreshWorkspace: () => Promise<void>;
  completeActivity: (achievementId: string, notes?: string) => Promise<{ ok: boolean; error?: string }>;
  startTracking: () => Promise<{ ok: boolean; error?: string }>;
  updateRules: (
    ruleIds: string[],
    patch: RulePatch | ((rule: ChallengeRule) => RulePatch)
  ) => Promise<{ ok: boolean; error?: string }>;
  updateReminderPrefs: (prefs: Partial<DemoDataset["reminderPreferences"]>) => Promise<void>;
  signOut: () => Promise<void>;
}

const StreakPilotContext = createContext<StreakPilotContextValue | null>(null);

export function StreakPilotProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [backendReachable, setBackendReachable] = useState(true);
  const [theme, setThemeState] = useState<"dark" | "light">("dark");

  const [demoState, setDemoState] = useState<DemoDataset>(() => createDemoDataset());
  const [challenges, setChallenges] = useState<ChallengeWithRules[]>([]);
  const [records, setRecords] = useState<ActivityRecord[]>([]);
  const [reminderPrefs, setReminderPrefs] = useState<DemoDataset["reminderPreferences"]>(
    () => createDemoDataset().reminderPreferences
  );

  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const setTheme = useCallback((next: "dark" | "light") => {
    setThemeState(next);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", next);
    }
    try {
      localStorage.setItem("sp_theme", next);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sp_theme");
      if (saved === "light" || saved === "dark") {
        queueMicrotask(() => setTheme(saved));
      }
    } catch {
      // ignore
    }
    registerServiceWorker().catch(() => undefined);

    const handleInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
  }, [setTheme]);

  const refreshWorkspace = useCallback(async () => {
    if (isDemoMode) {
      setChallenges(demoState.challenges);
      setRecords(demoState.records);
      setReminderPrefs(demoState.reminderPreferences);
      setLoading(false);
      return;
    }

    if (!isBackendConfigured()) {
      setBackendReachable(false);
      setLoading(false);
      return;
    }

    try {
      const backend = getBackendClient();
      const { data, error } = await backend.auth.getSession();
      if (error || !data?.session?.user) {
        setUser(null);
        setProfile(null);
        setChallenges([]);
        setRecords([]);
        setLoading(false);
        return;
      }

      const sessionUser = data.session.user;
      setUser({
        id: sessionUser.id,
        email: sessionUser.email ?? undefined,
        name: sessionUser.name ?? undefined,
      });
      setBackendReachable(true);

      const ws = await fetchUserWorkspaceData(sessionUser.id);
      // First visit: save the sign-up email and timezone so reminders can reach the user.
      let nextProfile = ws.profile;
      if (!nextProfile) {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        nextProfile = {
          id: sessionUser.id,
          display_name: sessionUser.name ?? "",
          email: sessionUser.email ?? "",
          timezone,
          theme: "dark",
          onboarding_completed: true,
        };
        await backend.from("profiles").upsert(nextProfile, { onConflict: "id" });
        await backend
          .from("reminder_preferences")
          .upsert({ user_id: sessionUser.id, enabled: true, timezone }, { onConflict: "user_id" });
      }
      // The evening email is only sent to people who have not opened the app that day.
      await backend
        .from("profiles")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", sessionUser.id);
      if (ws.reminderPreferences) setReminderPrefs(ws.reminderPreferences);
      setProfile(nextProfile);
      setChallenges(ws.challenges);
      setRecords(ws.records);
    } catch {
      setBackendReachable(false);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode, demoState]);

  useEffect(() => {
    queueMicrotask(() => {
      void refreshWorkspace();
    });
  }, [refreshWorkspace]);

  const enterDemoMode = useCallback(() => {
    const fresh = createDemoDataset();
    setDemoState(fresh);
    setIsDemoMode(true);
    setChallenges(fresh.challenges);
    setRecords(fresh.records);
    setReminderPrefs(fresh.reminderPreferences);
    setLoading(false);
  }, []);

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
    setChallenges([]);
    setRecords([]);
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createDemoDataset();
    setDemoState(fresh);
    if (isDemoMode) {
      setChallenges(fresh.challenges);
      setRecords(fresh.records);
      setReminderPrefs(fresh.reminderPreferences);
    }
  }, [isDemoMode]);

  const promptPwaInstall = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }, [installPrompt]);

  const completeActivity = useCallback(
    async (achievementId: string, notes = ""): Promise<{ ok: boolean; error?: string }> => {
      const nowIso = new Date().toISOString();
      const todayDate = nowIso.slice(0, 10);
      const rule = challenges.flatMap((c) => c.rules).find((r) => r.id === achievementId);
      const idempotencyKey = completionKey(achievementId, rule);

      if (isDemoMode) {
        const newRec: ActivityRecord = {
          id: `demo-rec-${Date.now()}`,
          achievementId,
          completedAt: nowIso,
          activityDate: todayDate,
          source: "manual",
          notes,
          idempotencyKey,
        };
        setDemoState((prev) => ({
          ...prev,
          records: [newRec, ...prev.records],
        }));
        setRecords((prev) => [newRec, ...prev]);
        return { ok: true };
      }

      if (!user) return { ok: false, error: "Not authenticated" };
      const backend = getBackendClient();
      const { error } = await backend.from("activity_records").insert({
        achievement_id: achievementId,
        activity_type: "manual_checkin",
        completed_at: nowIso,
        activity_date: todayDate,
        source_reference: "manual",
        notes,
        idempotency_key: idempotencyKey,
      });

      // 23505: this period's check-in is already stored, which is what the user wanted.
      if (error && error.code !== "23505") return { ok: false, error: error.message };
      await refreshWorkspace();
      return { ok: true };
    },
    [isDemoMode, user, challenges, refreshWorkspace]
  );

  const startTracking = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const tpl = CHALLENGE_TEMPLATES.find((t) => t.id === BADGE_TEMPLATE_ID)!;
    if (challenges.some((c) => c.rules.length > 0)) return { ok: true };
    const startDate = new Date().toISOString().slice(0, 10);

    if (isDemoMode) {
      const fresh = createDemoDataset();
      setDemoState(fresh);
      return { ok: true };
    }

    if (!user) return { ok: false, error: "Not authenticated" };
    const backend = getBackendClient();
    const { data: chalData, error: chalErr } = await backend
      .from("user_challenges")
      .insert({
        template_id: tpl.id,
        custom_name: tpl.name,
        description: tpl.description,
        category: tpl.category,
        status: "active",
        start_date: startDate,
        timezone: tpl.defaultTimezone,
      })
      .select()
      .single();

    if (chalErr || !chalData) {
      return { ok: false, error: chalErr?.message || "Could not start tracking" };
    }

    const { error: achErr } = await backend.from("achievements").insert(
      tpl.rules.map((r) => ({
        challenge_id: chalData.id,
        title: r.title,
        description: r.description ?? "",
        rule_type: r.ruleType,
        frequency: r.frequency,
        required_activity: r.requiredActivity,
        target_value: r.targetValue,
        rule_configuration: toRuleConfiguration(r),
      }))
    );
    if (achErr) return { ok: false, error: achErr.message };

    await refreshWorkspace();
    return { ok: true };
  }, [isDemoMode, user, challenges, refreshWorkspace]);

  const updateRules = useCallback(
    async (
      ruleIds: string[],
      patch: RulePatch | ((rule: ChallengeRule) => RulePatch)
    ): Promise<{ ok: boolean; error?: string }> => {
      const apply = (list: ChallengeWithRules[]) =>
        list.map((c) => ({
          ...c,
          rules: c.rules.map((r) =>
            ruleIds.includes(r.id)
              ? { ...r, ...(typeof patch === "function" ? patch(r) : patch) }
              : r
          ),
        }));

      if (isDemoMode) {
        setDemoState((prev) => ({ ...prev, challenges: apply(prev.challenges) }));
        setChallenges(apply);
        return { ok: true };
      }

      if (!user) return { ok: false, error: "Not authenticated" };
      const backend = getBackendClient();
      const targets = apply(challenges)
        .flatMap((c) => c.rules)
        .filter((r) => ruleIds.includes(r.id));
      for (const rule of targets) {
        const { error } = await backend
          .from("achievements")
          .update({ rule_configuration: toRuleConfiguration(rule) })
          .eq("id", rule.id);
        if (error) return { ok: false, error: error.message };
      }
      await refreshWorkspace();
      return { ok: true };
    },
    [isDemoMode, user, challenges, refreshWorkspace]
  );

  // Pages judge badges on shared and carried-over check-ins, not just the stored rows.
  const expandedRecords = useMemo(
    () => expandBadgeRecords(challenges.flatMap((c) => c.rules), records),
    [challenges, records]
  );

  const updateReminderPrefs = useCallback(
    async (prefs: Partial<DemoDataset["reminderPreferences"]>) => {
      const merged = { ...reminderPrefs, ...prefs };
      setReminderPrefs(merged);
      if (isDemoMode) {
        setDemoState((prev) => ({ ...prev, reminderPreferences: merged }));
        return;
      }
      if (!user) return;
      const backend = getBackendClient();
      await backend.from("reminder_preferences").upsert(
        {
          user_id: user.id,
          enabled: merged.enabled,
          timezone: merged.timezone,
          daily_preferences: {
            morningHour: merged.dailyMorningHour,
            eveningHour: merged.dailyEveningHour,
            emailEnabled: merged.emailEnabled,
          },
          quiet_hours: {
            enabled: merged.quietHoursEnabled,
            startHour: merged.quietStartHour,
            endHour: merged.quietEndHour,
          },
          advance_reminder_settings: { advanceHours: merged.advanceHours },
        },
        { onConflict: "user_id" }
      );
    },
    [isDemoMode, reminderPrefs, user]
  );

  const signOut = useCallback(async () => {
    if (isDemoMode) {
      exitDemoMode();
      return;
    }
    const backend = getBackendClient();
    await backend.auth.signOut();
    setUser(null);
    setProfile(null);
    setChallenges([]);
    setRecords([]);
  }, [isDemoMode, exitDemoMode]);

  return (
    <StreakPilotContext.Provider
      value={{
        loading,
        user,
        profile,
        isDemoMode,
        backendReachable,
        theme,
        setTheme,
        challenges,
        records: expandedRecords,
        reminderPrefs,
        canInstallPwa: Boolean(installPrompt),
        promptPwaInstall,
        enterDemoMode,
        exitDemoMode,
        resetDemoData,
        refreshWorkspace,
        completeActivity,
        startTracking,
        updateRules,
        updateReminderPrefs,
        signOut,
      }}
    >
      {children}
    </StreakPilotContext.Provider>
  );
}

export function useStreakPilot() {
  const ctx = useContext(StreakPilotContext);
  if (!ctx) {
    throw new Error("useStreakPilot must be used within StreakPilotProvider");
  }
  return ctx;
}
