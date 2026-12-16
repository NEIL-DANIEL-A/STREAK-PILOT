"use client";

import { useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { subscribeToPushNotifications } from "@/lib/pwa/pushClient";

const hourLabel = (h: number) => `${h % 12 || 12}:00 ${h < 12 ? "AM" : "PM"}`;
const HOURS = Array.from({ length: 24 }, (_, h) => h);

function RemindersContent() {
  const { user, isDemoMode, reminderPrefs, updateReminderPrefs } = useStreakPilot();
  const [status, setStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const enablePush = async () => {
    if (!user || isDemoMode) {
      setStatus("Sign in to turn on notifications.");
      return;
    }
    const res = await subscribeToPushNotifications(user.id, navigator.userAgent.slice(0, 40));
    setStatus(res.ok ? "Notifications are on for this device." : res.error || "Failed.");
  };

  const testPush = async () => {
    if (isDemoMode) {
      setStatus("Preview: your visit streak resets soon.");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/notifications/test", { method: "POST" });
      const data = await res.json();
      setStatus(
        data.ok ? `Test sent to ${data.sent} device(s).` : data.error || "Could not send a test."
      );
    } catch {
      setStatus("Could not send a test.");
    } finally {
      setSending(false);
    }
  };

  const hourSelect = (label: string, value: number, onChange: (h: number) => void) => (
    <label className="flex items-center gap-2 text-sm">
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className="field">
        {HOURS.map((h) => (
          <option key={h} value={h}>
            {hourLabel(h)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-2xl font-bold">Reminders</h1>

      <section className="surface-card rounded-2xl p-5 space-y-3">
        <label className="flex items-center justify-between gap-3 font-semibold">
          Evening email
          <input
            type="checkbox"
            checked={reminderPrefs.emailEnabled}
            onChange={(e) => updateReminderPrefs({ emailEnabled: e.target.checked })}
          />
        </label>
        <p className="text-xs text-[var(--text-secondary)]">
          Sent to {isDemoMode ? "your sign-up email" : user?.email} only if you have not opened the
          app that day.
        </p>
        {hourSelect("Send from", reminderPrefs.dailyEveningHour, (h) =>
          updateReminderPrefs({ dailyEveningHour: h })
        )}
      </section>

      <section className="surface-card rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Push notifications</h2>
        <div className="flex flex-wrap gap-2">
          <button onClick={enablePush} className="btn-primary px-3.5 py-2 rounded-xl text-xs">
            Turn on for this device
          </button>
          <button
            onClick={testPush}
            disabled={sending}
            className="elevated-card px-3.5 py-2 rounded-xl text-xs font-semibold"
          >
            Send test
          </button>
        </div>
        {status && (
          <p role="status" className="text-xs text-[var(--accent)]">
            {status}
          </p>
        )}
      </section>

      <section className="surface-card rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Quiet hours</h2>
        <div className="flex flex-wrap gap-4">
          {hourSelect("From", reminderPrefs.quietStartHour, (h) =>
            updateReminderPrefs({ quietStartHour: h })
          )}
          {hourSelect("To", reminderPrefs.quietEndHour, (h) =>
            updateReminderPrefs({ quietEndHour: h })
          )}
        </div>
        <p className="text-xs text-[var(--text-muted)]">Times are in {reminderPrefs.timezone}.</p>
      </section>
    </div>
  );
}

export default function RemindersPage() {
  return (
    <AuthGuard>
      <AppShell>
        <RemindersContent />
      </AppShell>
    </AuthGuard>
  );
}
