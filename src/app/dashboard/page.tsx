"use client";

import { useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { CheckCircle2, Circle, ExternalLink } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { RewardTracker } from "@/components/badges/RewardTracker";
import { StreakResetNotice } from "@/components/badges/StreakResetNotice";
import { AppShell } from "@/components/layout/AppShell";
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
  const { challenges, records, completeActivity } = useStreakPilot();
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

  return (
    <div className="space-y-4">
      <header className="surface-card rounded-3xl p-5 flex items-center gap-4">
        {ready && (
          <div
            role="img"
            aria-label={`${doneCount} of ${tasks.length} done`}
            className="grid w-20 h-20 shrink-0 place-items-center rounded-full"
            style={{
              background: `conic-gradient(var(--accent) ${percent}%, var(--border-strong) 0)`,
            }}
          >
            <span className="grid w-16 h-16 place-items-center rounded-full bg-[var(--bg-primary)] text-lg font-bold">
              {doneCount}/{tasks.length}
            </span>
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Today</h1>
          <p className="text-sm text-[var(--text-secondary)]">Resets at {resets} your time.</p>
          <a
            href={new URL(BADGE_SOURCE_URL).origin}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-sm text-[var(--accent)] hover:underline"
          >
            Open Builder Center <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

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
                    onClick={() => tick(rule.id, label)}
                    disabled={done || busy === rule.id}
                    aria-label={`Mark ${label} complete`}
                    className="shrink-0 !opacity-100"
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
            {message ?? "Tick each one after you do it. A missed tick restarts that streak."}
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
