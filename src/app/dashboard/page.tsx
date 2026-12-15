"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  Bell,
  CheckCircle2,
  Clock,
  Flame,
  Plus,
  ShieldAlert,
  Sparkles,
  Target,
} from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { evaluateRule, prioritizeTasks } from "@/lib/engine";
import { getNotificationPermissionState } from "@/lib/pwa/pushClient";

function DashboardContent() {
  const { user, profile, isDemoMode, challenges, records, completeActivity, reminderPrefs } =
    useStreakPilot();
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const now = useMemo(() => new Date(), []);

  const prioritized = useMemo(
    () => prioritizeTasks(challenges, records, now),
    [challenges, records, now]
  );

  const stats = useMemo(() => {
    const activeChallenges = challenges.filter((c) => c.status === "active").length;
    let completedAchievements = 0;
    let totalAchievements = 0;
    let maxActiveStreak = 0;

    for (const c of challenges) {
      for (const r of c.rules) {
        totalAchievements += 1;
        const ev = evaluateRule(r, records, now);
        if (ev.isAchievementCompleted) completedAchievements += 1;
        if (ev.currentStreak > maxActiveStreak) maxActiveStreak = ev.currentStreak;
      }
    }

    const dueToday = prioritized.filter((t) => !t.isCompleted).length;
    const urgentCount = prioritized.filter(
      (t) => !t.isCompleted && (t.priority === "critical" || t.streakAtRisk)
    ).length;

    return {
      activeChallenges,
      completedAchievements,
      totalAchievements,
      maxActiveStreak,
      dueToday,
      urgentCount,
    };
  }, [challenges, records, prioritized, now]);

  const handleComplete = async (achievementId: string, title: string) => {
    setCompletingId(achievementId);
    const res = await completeActivity(achievementId);
    setCompletingId(null);
    if (res.ok) {
      setToast(`Recorded completion for "${title}"`);
      setTimeout(() => setToast(null), 3500);
    }
  };

  const displayName = isDemoMode
    ? "Alex Rivera"
    : profile?.display_name || user?.name || user?.email?.split("@")[0] || "Builder";

  const urgentTasks = prioritized.filter(
    (t) => !t.isCompleted && (t.priority === "critical" || t.priority === "high" || t.streakAtRisk)
  );
  const todaysTasks = prioritized;

  const permState =
    typeof window !== "undefined" ? getNotificationPermissionState() : "default";

  // Reward milestone progress
  const rewardProgressPct =
    stats.totalAchievements > 0
      ? Math.round((stats.completedAchievements / stats.totalAchievements) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {displayName}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {stats.dueToday > 0
              ? `You have ${stats.dueToday} active ${
                  stats.dueToday === 1 ? "task" : "tasks"
                } pending before reset.`
              : "All scheduled tasks for the current period are complete."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/notifications"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium surface-card hover:bg-[var(--bg-elevated)]"
          >
            <Bell className="w-3.5 h-3.5 text-[var(--accent)]" />
            {permState === "granted" && reminderPrefs.enabled
              ? "Push Active"
              : "Setup Reminders"}
          </Link>
          <Link
            href="/challenges"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent)] text-slate-950 hover:bg-[var(--accent-hover)]"
          >
            <Plus className="w-3.5 h-3.5" />
            New Challenge
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Active Challenges",
            value: stats.activeChallenges,
            icon: Target,
            color: "text-[var(--accent)]",
          },
          {
            label: "Best Active Streak",
            value: `${stats.maxActiveStreak}d`,
            icon: Flame,
            color: "text-amber-400",
          },
          {
            label: "Tasks Due Today",
            value: stats.dueToday,
            icon: Clock,
            color: "text-sky-400",
          },
          {
            label: "Achievements Done",
            value: `${stats.completedAchievements}/${stats.totalAchievements}`,
            icon: Award,
            color: "text-emerald-400",
          },
        ].map((kpi) => (
          <div key={kpi.label} className="surface-card rounded-2xl p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>{kpi.label}</span>
              <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
            </div>
            <p className="text-2xl font-bold">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Today's Actions */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Today&apos;s Actions</h2>
            <span className="text-xs text-[var(--text-muted)]">
              Manual check-in • Synced to backend
            </span>
          </div>

          {todaysTasks.length === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center space-y-3">
              <Sparkles className="w-8 h-8 text-[var(--accent)] mx-auto" />
              <p className="font-semibold">No active challenges yet</p>
              <p className="text-sm text-[var(--text-secondary)]">
                Add the AWS Builder Center Student Rewards template or create a custom
                challenge to generate your daily tasks.
              </p>
              <Link
                href="/challenges"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent)] text-slate-950"
              >
                <Plus className="w-3.5 h-3.5" />
                Browse Templates
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {todaysTasks.map((task) => (
                <div
                  key={task.achievementId}
                  className={`surface-card rounded-2xl p-4 flex items-start justify-between gap-4 transition-all ${
                    task.isCompleted ? "opacity-65" : "hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      disabled={task.isCompleted || completingId === task.achievementId}
                      onClick={() => handleComplete(task.achievementId, task.title)}
                      aria-label={`Mark ${task.title} complete`}
                      className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                        task.isCompleted
                          ? "bg-emerald-500 border-emerald-500 text-slate-950"
                          : task.streakAtRisk
                            ? "border-red-400 hover:bg-red-500/20"
                            : "border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                      }`}
                    >
                      {task.isCompleted && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`text-sm font-semibold ${
                            task.isCompleted ? "line-through" : ""
                          }`}
                        >
                          {task.title}
                        </p>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                          {task.challengeName}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        {task.reason}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-[var(--text-muted)]">
                        <span>Timezone: {task.timezone}</span>
                        {task.hoursRemaining !== null && !task.isCompleted && (
                          <span>Due in {task.hoursRemaining}h</span>
                        )}
                        {task.currentStreak > 0 && (
                          <span className="text-amber-400 font-medium">
                            {task.currentStreak} streak
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 flex flex-col items-end gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase ${
                        task.isCompleted
                          ? "bg-emerald-500/15 text-emerald-400"
                          : task.priority === "critical"
                            ? "bg-red-500/15 text-red-400"
                            : task.priority === "high"
                              ? "bg-amber-500/15 text-amber-400"
                              : "bg-[var(--accent-soft)] text-[var(--accent)]"
                      }`}
                    >
                      {task.isCompleted ? "Done" : task.priority}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {task.progressPercentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Urgent Actions & Reward Milestone */}
        <div className="lg:col-span-5 space-y-6">
          {/* Urgent Actions */}
          <div className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Urgent Actions
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                {urgentTasks.length} flagged
              </span>
            </div>

            {urgentTasks.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                No streaks are currently at risk. Keep up the steady pace!
              </p>
            ) : (
              <div className="space-y-2.5">
                {urgentTasks.slice(0, 4).map((t) => (
                  <div
                    key={t.achievementId}
                    className="elevated-card rounded-xl p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{t.title}</span>
                      {t.streakAtRisk && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 font-semibold">
                          Streak at Risk
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">{t.reason}</p>
                    <button
                      onClick={() => handleComplete(t.achievementId, t.title)}
                      className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      Mark Complete Now →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reward Progress */}
          <div className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Award className="w-4 h-4 text-[var(--accent)]" />
                Reward Milestone Tracker
              </h2>
              <span className="text-xs font-semibold text-[var(--accent)]">
                {rewardProgressPct}%
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] transition-all"
                style={{ width: `${rewardProgressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              {[
                { label: "Tier 1", pct: 33 },
                { label: "Tier 2", pct: 66 },
                { label: "Final", pct: 100 },
              ].map((m) => {
                const reached = rewardProgressPct >= m.pct;
                return (
                  <div
                    key={m.label}
                    className={`p-2 rounded-xl border ${
                      reached
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                        : "elevated-card text-[var(--text-muted)]"
                    }`}
                  >
                    <p className="font-semibold">{m.label}</p>
                    <p className="text-[10px]">{m.pct}%</p>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl p-3 bg-[var(--bg-elevated)] flex items-start gap-2 text-[11px] text-[var(--text-secondary)]">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Manual tracker only. Official badges, vouchers, and eligibility must be
                confirmed directly on AWS Builder Center.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AuthGuard>
      <AppShell>
        <DashboardContent />
      </AppShell>
    </AuthGuard>
  );
}
