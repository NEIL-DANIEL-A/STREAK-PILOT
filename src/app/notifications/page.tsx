"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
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

  const times = reminderPrefs.pushHours;
  const setTimes = (next: number[]) =>
    updateReminderPrefs({ pushHours: [...next].sort((a, b) => a - b) });
  // The first default time not already taken, then any free hour.
  const addTime = () => {
    const next = [9, 13, 18, 21, ...HOURS].find((h) => !times.includes(h));
    if (next !== undefined) setTimes([...times, next]);
  };
  return (
    <div className="space-y-10">
      <PageHeader title="Reminders" note="So a streak never ends because you forgot" />

      {/* Email reminders are switched off for now; the settings are in git history. */}

      <div className="max-w-2xl">
        <section className="border-b border-[var(--line)] pb-6">
          <label className="flex items-center justify-between gap-4">
            <span className="heading">Push notifications</span>
            <input
              type="checkbox"
              className="switch"
              checked={reminderPrefs.enabled}
              onChange={(e) => updateReminderPrefs({ enabled: e.target.checked })}
            />
          </label>
          <p className="mt-2 text-[var(--text-secondary)]">
            Sent to every device you turn on, for tasks still unticked.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={enablePush} className="btn btn-primary">
              Turn on for this device
            </button>
            <button onClick={testPush} disabled={sending} className="btn">
              Send test
            </button>
          </div>
          {status && (
            <p role="status" className="mt-4 font-medium text-[var(--accent)]">
              {status}
            </p>
          )}
        </section>

        <section className="pt-6">
          <h2 className="heading">Times</h2>
          <p className="mt-2 text-[var(--text-secondary)]">
            {times.length === 0
              ? "With no times added, one notification at noon lists everything still unticked."
              : ""}
            {` Times are in ${reminderPrefs.timezone}.`}
          </p>
          {times.length > 0 && (
            <ul className="mt-4 space-y-3">
              {times.map((time, i) => (
                <li key={time} className="flex items-center gap-2">
                  <select
                    aria-label={`Reminder ${i + 1}`}
                    value={time}
                    onChange={(e) =>
                      setTimes(times.map((t) => (t === time ? Number(e.target.value) : t)))
                    }
                    className="field min-w-36"
                  >
                    {HOURS.filter((h) => h === time || !times.includes(h)).map((h) => (
                      <option key={h} value={h}>
                        {hourLabel(h)}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => setTimes(times.filter((t) => t !== time))}
                    aria-label={`Remove the ${hourLabel(time)} reminder`}
                    className="grid size-11 place-items-center"
                  >
                    <X className="size-5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            onClick={addTime}
            disabled={times.length === HOURS.length}
            className="btn mt-4"
          >
            <Plus className="size-4" />
            Add reminder
          </button>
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
