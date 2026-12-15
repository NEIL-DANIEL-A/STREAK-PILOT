"use client";

import React, { useMemo, useState } from "react";
import { DateTime } from "luxon";
import { Flame, Trophy } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { evaluateRule, getDailyPeriodWindow } from "@/lib/engine";

function StreaksContent() {
  const { challenges, records } = useStreakPilot();
  const allRules = useMemo(() => challenges.flatMap((c) => c.rules), [challenges]);
  const [selectedRuleId, setSelectedRuleId] = useState<string>("");

  const activeRule = useMemo(
    () => allRules.find((r) => r.id === selectedRuleId) ?? allRules[0] ?? null,
    [allRules, selectedRuleId]
  );

  const now = useMemo(() => new Date(), []);
  const evaluation = useMemo(
    () => (activeRule ? evaluateRule(activeRule, records, now) : null),
    [activeRule, records, now]
  );

  // Build 84-day (12-week) contribution heatmap in the rule's timezone
  const heatmapDays = useMemo(() => {
    if (!activeRule) return [];
    const tz = activeRule.timezone || "UTC";
    const today = DateTime.now().setZone(tz).startOf("day");
    const completedSet = new Set(evaluation?.completedDates ?? []);

    // Also count multiple completions per day if any
    const countMap = new Map<string, number>();
    for (const r of records) {
      if (r.achievementId !== activeRule.id) continue;
      const key = getDailyPeriodWindow(
        r.completedAt,
        tz,
        activeRule.dailyResetHour ?? 0
      ).key;
      countMap.set(key, (countMap.get(key) ?? 0) + 1);
    }

    return Array.from({ length: 84 }, (_, idx) => {
      const dt = today.minus({ days: 83 - idx });
      const key = dt.toFormat("yyyy-MM-dd");
      const count = countMap.get(key) ?? (completedSet.has(key) ? 1 : 0);
      return { key, label: dt.toFormat("MMM dd"), count };
    });
  }, [activeRule, evaluation, records]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Streak Analytics</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Timezone-accurate streak history recalculated from immutable activity records.
          </p>
        </div>

        {allRules.length > 0 && (
          <select
            value={activeRule?.id ?? ""}
            onChange={(e) => setSelectedRuleId(e.target.value)}
            className="px-3.5 py-2 rounded-xl text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
          >
            {allRules.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.timezone})
              </option>
            ))}
          </select>
        )}
      </div>

      {!activeRule || !evaluation ? (
        <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
          Add a challenge rule to view streak analytics.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Current Streak",
                value: evaluation.currentStreak,
                icon: Flame,
                color: "text-amber-400",
              },
              {
                label: "Longest Streak",
                value: evaluation.longestStreak,
                icon: Trophy,
                color: "text-emerald-400",
              },
              {
                label: "Goal Target",
                value: evaluation.targetValue,
                icon: Trophy,
                color: "text-[var(--accent)]",
              },
              {
                label: "Remaining",
                value: Math.max(0, evaluation.targetValue - evaluation.currentProgress),
                icon: Flame,
                color: "text-[var(--text-secondary)]",
              },
            ].map((stat) => (
              <div key={stat.label} className="surface-card rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>{stat.label}</span>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
                <p className="text-2xl font-bold">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-base">
                12-Week Activity Heatmap ({activeRule.timezone})
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                {evaluation.completedDates.length} active days
              </span>
            </div>

            <div className="grid grid-cols-12 sm:grid-cols-14 gap-1.5">
              {heatmapDays.map((d) => (
                <div
                  key={d.key}
                  title={`${d.label}: ${d.count} completions`}
                  className={`aspect-square rounded-sm transition-colors ${
                    d.count === 0
                      ? "bg-[var(--bg-elevated)]"
                      : d.count === 1
                        ? "bg-emerald-500/60"
                        : "bg-emerald-400"
                  }`}
                />
              ))}
            </div>

            {evaluation.missedDates.length > 0 && (
              <p className="text-xs text-[var(--text-muted)]">
                Missed days since start: {evaluation.missedDates.slice(-5).join(", ")}
                {evaluation.missedDates.length > 5
                  ? ` (+${evaluation.missedDates.length - 5} more)`
                  : ""}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function StreaksPage() {
  return (
    <AuthGuard>
      <AppShell>
        <StreaksContent />
      </AppShell>
    </AuthGuard>
  );
}
