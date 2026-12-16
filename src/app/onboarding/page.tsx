"use client";

import { BADGE_TEMPLATE_ID } from "@/lib/engine/badges";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCircle2, Globe, Loader2, Target, Zap } from "lucide-react";
import { getBackendClient } from "@/lib/amplify/client";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { CHALLENGE_TEMPLATES } from "@/lib/engine";
import { subscribeToPushNotifications } from "@/lib/pwa/pushClient";

const COMMON_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isDemoMode, createChallengeFromTemplate, refreshWorkspace } =
    useStreakPilot();

  const [displayName, setDisplayName] = useState(() => user?.name ?? "");
  const [timezone, setTimezone] = useState(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch {
      return "UTC";
    }
  });
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    CHALLENGE_TEMPLATES[0].id
  );
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleEnablePush = async () => {
    if (!user) {
      setPushStatus("Push notifications can be enabled once signed in.");
      return;
    }
    const res = await subscribeToPushNotifications(user.id, navigator.userAgent.slice(0, 40));
    setPushStatus(res.ok ? "Push notifications enabled!" : res.error || "Permission skipped.");
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (user && !isDemoMode) {
        const backend = getBackendClient();
        await backend.from("profiles").upsert(
          {
            id: user.id,
            display_name: displayName.trim() || user.name || "Student",
            email: user.email || "",
            timezone,
            onboarding_completed: true,
          },
          { onConflict: "id" }
        );
        await backend.from("reminder_preferences").upsert(
          {
            user_id: user.id,
            enabled: true,
            timezone,
          },
          { onConflict: "user_id" }
        );
      }
      if (selectedTemplateId) {
        await createChallengeFromTemplate(selectedTemplateId, undefined, timezone);
      }
      await refreshWorkspace();
      router.push(selectedTemplateId === BADGE_TEMPLATE_ID ? "/badges" : "/dashboard");
    } finally {
      setSaving(false);
    }
  };

  const tzOptions = COMMON_TIMEZONES.includes(timezone)
    ? COMMON_TIMEZONES
    : [timezone, ...COMMON_TIMEZONES];

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form
        onSubmit={handleComplete}
        className="w-full max-w-xl surface-card rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)]">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Welcome to StreakPilot</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Let&apos;s configure your timezone, reminders, and first challenge.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">
              Display Name
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[var(--accent)]" />
              Preferred Timezone (auto-detected)
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
            >
              {tzOptions.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-[var(--accent)]" />
              Choose Your First Challenge
            </label>
            <div className="grid gap-2.5">
              {CHALLENGE_TEMPLATES.map((tpl) => (
                <label
                  key={tpl.id}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    selectedTemplateId === tpl.id
                      ? "bg-[var(--accent-soft)] border-[var(--accent)]"
                      : "elevated-card"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="template"
                      checked={selectedTemplateId === tpl.id}
                      onChange={() => setSelectedTemplateId(tpl.id)}
                      className="mt-1"
                    />
                    <div>
                      <p className="text-sm font-semibold">{tpl.name}</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {tpl.description}
                      </p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="elevated-card rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Bell className="w-4 h-4 text-[var(--accent)]" />
              Background Push Reminders
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              StreakPilot sends Web Push notifications before your daily or weekly
              reset—even when the website is closed. On iOS, add StreakPilot to your
              Home Screen first to enable push notifications.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleEnablePush}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent)] text-slate-950"
              >
                Enable Push Notifications
              </button>
              <span className="text-xs text-[var(--text-muted)]">
                Or skip now and enable later in Notifications
              </span>
            </div>
            {pushStatus && (
              <p className="text-xs text-[var(--accent)] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {pushStatus}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 rounded-xl font-semibold text-sm bg-[var(--accent)] text-slate-950 hover:bg-[var(--accent-hover)] flex items-center justify-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          Launch Dashboard
        </button>
      </form>
    </div>
  );
}
