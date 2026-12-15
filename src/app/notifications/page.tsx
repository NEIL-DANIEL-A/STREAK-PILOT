"use client";

import React, { useState } from "react";
import { Bell, CheckCircle2, Send, ShieldAlert } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import {
  getNotificationPermissionState,
  subscribeToPushNotifications,
  type PushPermissionState,
} from "@/lib/pwa/pushClient";

function NotificationsContent() {
  const { user, isDemoMode, reminderPrefs, updateReminderPrefs } = useStreakPilot();
  const [permState, setPermState] = useState<PushPermissionState>(() =>
    getNotificationPermissionState()
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [sendingTest, setSendingTest] = useState(false);

  const handleSubscribe = async () => {
    setStatusMsg(null);
    if (!user || isDemoMode) {
      setStatusMsg(
        "Demo Mode: In a real signed-in session, this registers your Service Worker and stores a VAPID PushSubscription in PostgreSQL."
      );
      return;
    }
    const res = await subscribeToPushNotifications(user.id, navigator.userAgent.slice(0, 40));
    setPermState(getNotificationPermissionState());
    setStatusMsg(res.ok ? "Push subscription active on this device!" : res.error || "Failed.");
  };

  const handleTestNotification = async () => {
    setSendingTest(true);
    setStatusMsg(null);
    try {
      if (isDemoMode) {
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("StreakPilot Demo Notification", {
            body: "Your 27-day AWS Builder Center Login streak resets in 2h!",
          });
          setStatusMsg("Displayed local browser notification preview.");
        } else {
          setStatusMsg("Preview: 'Your 27-day AWS Builder Center Login streak resets in 2h!'");
        }
        return;
      }
      const res = await fetch("/api/notifications/test", { method: "POST" });
      const data = await res.json();
      setStatusMsg(
        data.ok
          ? `Sent test push notification to ${data.sent} device(s).`
          : data.error || "Could not send test notification."
      );
    } finally {
      setSendingTest(false);
    }
  };

  const permLabel =
    permState === "granted"
      ? "Permission granted"
      : permState === "denied"
        ? "Permission denied"
        : permState === "unsupported"
          ? "Push subscription unavailable"
          : "Not requested";

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Notification Settings</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Configure Web Push delivery, quiet hours, and advance deadline reminders.
        </p>
      </div>

      {/* Permission & Device Status */}
      <div className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <h2 className="font-semibold">Browser Push Status</h2>
              <p className="text-xs text-[var(--text-secondary)]">Status: {permLabel}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSubscribe}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--accent)] text-slate-950"
            >
              Enable Push on This Device
            </button>
            <button
              onClick={handleTestNotification}
              disabled={sendingTest}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold elevated-card hover:border-[var(--accent)]"
            >
              <Send className="w-3.5 h-3.5" />
              Send Test Notification
            </button>
          </div>
        </div>

        {permState === "denied" && (
          <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-300">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Browser notifications are blocked. Re-enable them in your browser site
              settings, or rely on StreakPilot&apos;s in-app Urgent Actions banner.
            </span>
          </div>
        )}

        {statusMsg && (
          <div className="rounded-xl p-3 bg-[var(--accent-soft)] text-xs text-[var(--accent)] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}
      </div>

      {/* Schedule & Quiet Hours */}
      <div className="surface-card rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Reminder Schedule & Quiet Hours</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Reminders never fire during your configured quiet hours.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={reminderPrefs.enabled}
              onChange={(e) => updateReminderPrefs({ enabled: e.target.checked })}
            />
            Enabled
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-[var(--text-secondary)]">
              Advance Deadline Reminder (hours before reset)
            </label>
            <input
              type="number"
              min={1}
              max={24}
              value={reminderPrefs.advanceHours}
              onChange={(e) =>
                updateReminderPrefs({ advanceHours: Number(e.target.value) })
              }
              className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)]">
              Reminder Timezone
            </label>
            <select
              value={reminderPrefs.timezone}
              onChange={(e) => updateReminderPrefs({ timezone: e.target.value })}
              className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
            >
              <option value="UTC">UTC</option>
              <option value="Asia/Kolkata">Asia/Kolkata</option>
              <option value="America/New_York">America/New_York</option>
              <option value="Europe/London">Europe/London</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
          <div>
            <label className="text-xs text-[var(--text-secondary)]">
              Quiet Hours Start (0-23)
            </label>
            <input
              type="number"
              min={0}
              max={23}
              value={reminderPrefs.quietStartHour}
              onChange={(e) =>
                updateReminderPrefs({ quietStartHour: Number(e.target.value) })
              }
              className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)]">
              Quiet Hours End (0-23)
            </label>
            <input
              type="number"
              min={0}
              max={23}
              value={reminderPrefs.quietEndHour}
              onChange={(e) =>
                updateReminderPrefs({ quietEndHour: Number(e.target.value) })
              }
              className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <AuthGuard>
      <AppShell>
        <NotificationsContent />
      </AppShell>
    </AuthGuard>
  );
}
