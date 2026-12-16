"use client";

import { useState } from "react";
import { Bell, Mail, Moon, Smartphone } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { currentPushEndpoint, subscribeToPushNotifications } from "@/lib/pwa/pushClient";

const hourLabel = (h: number) => `${h % 12 || 12}:00 ${h < 12 ? "AM" : "PM"}`;
const HOURS = Array.from({ length: 24 }, (_, h) => h);

function RemindersContent() {
  const { user, reminderPrefs, updateReminderPrefs } = useStreakPilot();
  const [status, setStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const enablePush = async () => {
    if (!user) {
      setStatus("Sign in to turn on notifications.");
      return;
    }
    const res = await subscribeToPushNotifications(user.id, navigator.userAgent.slice(0, 40));
    setStatus(res.ok ? "Notifications are on for this device." : res.error || "Failed.");
  };

  const testPush = async () => {
    setSending(true);
    try {
      const res = await fetch("/api/notifications/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: await currentPushEndpoint() }),
      });
      const data = await res.json();
      setStatus(
        data.ok ? "Test sent to this device." : data.error || "Could not send a test."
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
    <div className="space-y-4">
      <PageHeader icon={Bell} title="Reminders" note="So a streak never ends because you forgot." />

      <div className="grid lg:grid-cols-2 gap-3 items-stretch">

      <section className="surface-card rounded-3xl p-5 space-y-3">
        <label className="flex items-center justify-between gap-3 font-semibold">
          <span className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[var(--accent)]" />
            Evening email
          </span>
          <input
            type="checkbox"
            className="switch"
            checked={reminderPrefs.emailEnabled}
            onChange={(e) => updateReminderPrefs({ emailEnabled: e.target.checked })}
          />
        </label>
        <p className="text-xs text-[var(--text-secondary)]">
          Sent to {user?.email} only if you have not opened the
          app that day.
        </p>
        {hourSelect("Send from", reminderPrefs.dailyEveningHour, (h) =>
          updateReminderPrefs({ dailyEveningHour: h })
        )}
      </section>

      <section className="surface-card rounded-3xl p-5 space-y-3">
        <label className="flex items-center justify-between gap-3 font-semibold">
          <span className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[var(--accent)]" />
            Push notifications
          </span>
          <input
            type="checkbox"
            className="switch"
            checked={reminderPrefs.enabled}
            onChange={(e) => updateReminderPrefs({ enabled: e.target.checked })}
          />
        </label>
        <p className="text-xs text-[var(--text-secondary)]">
          Sent to every device you turn on, for tasks still unticked, with a last call shortly
          before reset.
        </p>
        <label className="flex items-center gap-2 text-sm">
          Remind me at
          <select
            value={reminderPrefs.pushHour ?? "auto"}
            onChange={(e) =>
              updateReminderPrefs({
                pushHour: e.target.value === "auto" ? null : Number(e.target.value),
              })
            }
            className="field"
          >
            <option value="auto">Automatic</option>
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {hourLabel(h)}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <button onClick={enablePush} className="btn-primary px-3.5 py-2 rounded-xl text-xs">
            Turn on for this device
          </button>
          <button
            onClick={testPush}
            disabled={sending}
            className="btn-glass px-3.5 py-2 rounded-xl text-xs"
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

      <section className="surface-card rounded-3xl p-5 space-y-3 lg:col-span-2">
        <h2 className="font-semibold flex items-center gap-2">
          <Moon className="w-4 h-4 text-[var(--accent)]" />
          Quiet hours
        </h2>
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
