"use client";

import React, { useMemo } from "react";
import { Award, CheckCircle2, Flame } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { evaluateRule } from "@/lib/engine";

function AchievementsContent() {
  const { challenges, records, completeActivity } = useStreakPilot();
  const now = useMemo(() => new Date(), []);

  const items = useMemo(() => {
    return challenges.flatMap((c) =>
      c.rules.map((r) => ({
        challengeName: c.name,
        rule: r,
        eval: evaluateRule(r, records, now),
      }))
    );
  }, [challenges, records, now]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Achievement & Badge Tracker</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Detailed progress across daily streaks, consecutive weekly rules, and cumulative
          milestones.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {items.map(({ challengeName, rule, eval: ev }) => (
          <div key={rule.id} className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                  {challengeName}
                </span>
                <h2 className="font-semibold text-base mt-0.5">{rule.title}</h2>
                {rule.description && (
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {rule.description}
                  </p>
                )}
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-[var(--bg-elevated)] text-[var(--text-secondary)] shrink-0">
                {rule.ruleType}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span>
                  Progress: <strong>{ev.currentProgress}</strong> / {ev.targetValue}
                </span>
                <span className="font-semibold text-[var(--accent)]">
                  {ev.progressPercentage}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    ev.isAchievementCompleted ? "bg-emerald-500" : "bg-[var(--accent)]"
                  }`}
                  style={{ width: `${ev.progressPercentage}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  Streak: {ev.currentStreak}
                </span>
                <span>Timezone: {rule.timezone}</span>
              </div>

              {ev.isAchievementCompleted ? (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                  <Award className="w-3.5 h-3.5" />
                  Completed
                </span>
              ) : (
                <button
                  disabled={ev.isCompletedForCurrentPeriod}
                  onClick={() => completeActivity(rule.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-slate-950 disabled:opacity-50 transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {ev.isCompletedForCurrentPeriod ? "Done This Period" : "Log Activity"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AchievementsPage() {
  return (
    <AuthGuard>
      <AppShell>
        <AchievementsContent />
      </AppShell>
    </AuthGuard>
  );
}
