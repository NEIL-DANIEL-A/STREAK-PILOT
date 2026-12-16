"use client";

import React, { useMemo, useState } from "react";
import { DateTime } from "luxon";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Repeat, Target } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { activeTierRules, getBadge, getDailyPeriodWindow } from "@/lib/engine";

function CalendarContent() {
  const { challenges, records } = useStreakPilot();
  const [weekOffset, setWeekOffset] = useState(0);
  const [challengeFilter, setChallengeFilter] = useState("all");

  const weekStart = useMemo(
    () => DateTime.utc().startOf("week").plus({ weeks: weekOffset }),
    [weekOffset]
  );

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => weekStart.plus({ days: i })),
    [weekStart]
  );

  const filteredChallenges = useMemo(
    () =>
      challengeFilter === "all"
        ? challenges
        : challenges.filter((c) => c.id === challengeFilter),
    [challenges, challengeFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Calendar & Planner</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Weekly schedule of recurring tasks, resets, and completed check-ins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={challengeFilter}
            onChange={(e) => setChallengeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
          >
            <option value="all">All Challenges</option>
            {challenges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 surface-card rounded-xl p-1">
            <button
              onClick={() => setWeekOffset((w) => w - 1)}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]"
              aria-label="Previous week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setWeekOffset(0)}
              className="px-2.5 py-1 text-xs font-medium"
            >
              Today
            </button>
            <button
              onClick={() => setWeekOffset((w) => w + 1)}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]"
              aria-label="Next week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
        <CalendarIcon className="w-4 h-4 text-[var(--accent)]" />
        <span>
          Week of {weekStart.toFormat("MMM dd, yyyy")} –{" "}
          {weekStart.plus({ days: 6 }).toFormat("MMM dd, yyyy")}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {days.map((day) => {
          const dayKey = day.toFormat("yyyy-MM-dd");
          const isToday = dayKey === DateTime.utc().toFormat("yyyy-MM-dd");
          const isSunday = day.weekday === 7;

          const dayRules = filteredChallenges.flatMap((c) =>
            activeTierRules(c.rules, records).map((r) => {
              const completedOnDay = records.some(
                (rec) =>
                  rec.achievementId === r.id &&
                  getDailyPeriodWindow(rec.completedAt, r.timezone, r.dailyResetHour ?? 0)
                    .key === dayKey
              );
              return { challengeName: c.name, rule: r, completedOnDay };
            })
          );

          return (
            <div
              key={dayKey}
              className={`surface-card rounded-2xl p-3.5 space-y-3 min-h-[220px] ${
                isToday ? "border-[var(--accent)]" : ""
              }`}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <div>
                  <p className="text-[11px] text-[var(--text-muted)] uppercase">
                    {day.toFormat("ccc")}
                  </p>
                  <p className="text-sm font-bold">{day.toFormat("dd MMM")}</p>
                </div>
                {isSunday && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">
                    Weekly Reset
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {dayRules
                  .filter(
                    ({ rule }) =>
                      rule.frequency === "daily" ||
                      (rule.frequency === "weekly" && isSunday) ||
                      rule.frequency === "once"
                  )
                  .slice(0, 5)
                  .map(({ rule, completedOnDay }) => (
                    <div
                      key={rule.id}
                      className={`p-2 rounded-xl text-[11px] border ${
                        completedOnDay
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                          : "elevated-card text-[var(--text-secondary)]"
                      }`}
                    >
                      <div className="flex items-center gap-1 font-medium truncate">
                        {rule.frequency === "once" ? (
                          <Target className="w-3 h-3 shrink-0 text-[var(--warning)]" />
                        ) : (
                          <Repeat className="w-3 h-3 shrink-0 text-[var(--accent)]" />
                        )}
                        <span className="truncate">{getBadge(rule.badgeId)?.action ?? rule.title}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CalendarPage() {
  return (
    <AuthGuard>
      <AppShell>
        <CalendarContent />
      </AppShell>
    </AuthGuard>
  );
}
