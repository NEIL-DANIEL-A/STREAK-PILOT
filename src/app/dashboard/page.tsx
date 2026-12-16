"use client";

import { useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { CheckCircle2, Circle, ExternalLink } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { RewardTracker } from "@/components/badges/RewardTracker";
import { StreakResetNotice } from "@/components/badges/StreakResetNotice";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Ring } from "@/components/ui/Ring";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import {
  activeTierRules,
  BADGE_SOURCE_URL,
  evaluateRule,
  getBadge,
  getDailyPeriodWindow,
  needsCheckIn,
} from "@/lib/engine";

const UNIT: Record<string, string> = { daily: "days", weekly: "weeks", flexible: "articles" };

function TodayContent() {
  const { challenges, records, completeActivity, uncompleteActivity } = useStreakPilot();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const rules = challenges.flatMap((c) => c.rules);
  const tasks = activeTierRules(rules, records);
  const resets = DateTime.fromISO(getDailyPeriodWindow(new Date(), "UTC").endUtc)
    .toLocal()
    .toFormat("h:mm a");

  const doneCount = tasks.filter((r) => evaluateRule(r, records).isCompletedForCurrentPeriod).length;
  const percent = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 100;
  const ready = rules.length > 0 && !needsCheckIn(rules);

  const tick = async (id: string, label: string) => {
    setBusy(id);
    const res = await completeActivity(id);
    setBusy(null);
    setMessage(res.ok ? `Recorded completion for "${label}"` : res.error || "Could not save");
  };

  const untick = async (id: string, label: string) => {
    setBusy(id);
    const res = await uncompleteActivity(id);
    setBusy(null);
    setMessage(res.ok ? `Removed the tick for "${label}"` : res.error || "Could not undo");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Today"
        lead={
          ready ? (
            <Ring size={80} percent={percent} label={`${doneCount} of ${tasks.length} done`}>
              <span className="text-lg">
                {doneCount}/{tasks.length}
              </span>
            </Ring>
          ) : undefined
        }
        note={<>Resets at {resets} your time.</>}
      >
        <a
          href={new URL(BADGE_SOURCE_URL).origin}
          target="_blank"
          rel="noreferrer"
          className="btn-glass inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs"
        >
          Open Builder Center <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </PageHeader>

      {rules.length === 0 || needsCheckIn(rules) ? (
        <div className="surface-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm">First, tell us where you are on your badges.</span>
          <Link href="/badges" className="btn-primary px-4 py-2 rounded-xl text-sm">
            Do the badge check-in
          </Link>
        </div>
      ) : (
        <>
          <StreakResetNotice />

          <ul className="space-y-2">
            {tasks.length === 0 && (
              <li className="surface-card rounded-2xl p-5 text-sm">Every daily and weekly badge is earned.</li>
            )}
            {tasks.map((rule) => {
              const info = getBadge(rule.badgeId);
              const label = info?.action ?? rule.title;
              const ev = evaluateRule(rule, records);
              const done = ev.isCompletedForCurrentPeriod;
              return (
                <li
                  key={rule.id}
                  className={`surface-card rounded-2xl flex items-center gap-3 p-4 ${done ? "opacity-60" : ""}`}
                >
                  <button
                    onClick={() => (done ? untick : tick)(rule.id, label)}
                    disabled={busy === rule.id}
                    aria-label={done ? `Undo ${label}` : `Mark ${label} complete`}
                    className="shrink-0"
                  >
                    {done ? (
                      <CheckCircle2 className="w-7 h-7 text-[var(--success)]" />
                    ) : (
                      <Circle className="w-7 h-7 text-[var(--accent)]" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold ${done ? "line-through" : ""}`}>{label}</p>
                    <p className="text-xs text-[var(--text-muted)]">{info?.name}</p>
                  </div>
                  <span className="text-xs text-[var(--text-secondary)] text-right">
                    {ev.currentProgress} / {ev.targetValue} {UNIT[rule.frequency]}
                  </span>
                </li>
              );
            })}
          </ul>

          <p role="status" className="text-xs text-[var(--text-secondary)]">
            {message ?? "Tick each one after you do it, or tap a tick again to remove it."}
          </p>

          <RewardTracker />
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AuthGuard>
      <AppShell>
        <TodayContent />
      </AppShell>
    </AuthGuard>
  );
}
