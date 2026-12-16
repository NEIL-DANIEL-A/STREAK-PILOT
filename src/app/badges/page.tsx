"use client";

import React, { useMemo, useState } from "react";
import { DateTime } from "luxon";
import { Award, CheckCircle2, ExternalLink, Flame } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { CheckInForm } from "@/components/badges/CheckInForm";
import { RewardTracker } from "@/components/badges/RewardTracker";
import { StreakResetNotice } from "@/components/badges/StreakResetNotice";
import { AppShell } from "@/components/layout/AppShell";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import {
  BADGE_CHECKED_AT,
  BADGE_SOURCE_URL,
  BADGE_TEMPLATE_ID,
  CONFIDENCE_LABEL,
  evaluateRule,
  getBadge,
  getDailyPeriodWindow,
  getWeeklyPeriodWindow,
  needsCheckIn,
} from "@/lib/engine";

function BadgesContent() {
  const { challenges, records, completeActivity, updateRules, createChallengeFromTemplate } =
    useStreakPilot();
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [editing, setEditing] = useState(false);

  const rules = useMemo(
    () => challenges.flatMap((c) => c.rules).filter((r) => r.badgeId),
    [challenges]
  );

  const report = (res: { ok: boolean; error?: string }) => {
    setNow(new Date());
    setError(res.ok ? null : res.error || "Something went wrong. Please try again.");
  };

  const dayEnd = getDailyPeriodWindow(now, "UTC").endUtc;
  const weekEnd = getWeeklyPeriodWindow(now, "UTC").endUtc;
  const local = (iso: string) => DateTime.fromISO(iso).toLocal().toFormat("ccc h:mm a");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Builder Center Badges</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Streaks run on UTC. In your time, today resets {local(dayEnd)} and this week resets{" "}
          {local(weekEnd)}.
        </p>
        <a
          href={BADGE_SOURCE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:underline mt-1"
        >
          Official badge FAQ (checked {BADGE_CHECKED_AT}) <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}

      {rules.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center space-y-3">
          <Award className="w-8 h-8 text-[var(--accent)] mx-auto" />
          <p className="font-semibold">You are not tracking badges yet</p>
          <button
            onClick={async () => report(await createChallengeFromTemplate(BADGE_TEMPLATE_ID))}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent)] text-slate-950"
          >
            Track all 21 badges
          </button>
        </div>
      ) : editing || needsCheckIn(rules) ? (
        <CheckInForm
          onDone={() => {
            setEditing(false);
            setNow(new Date());
          }}
        />
      ) : (
        <>
          <StreakResetNotice />
          <RewardTracker />

          <button
            onClick={() => setEditing(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold elevated-card"
          >
            Update my streaks and badges
          </button>

          <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rules.map((rule) => {
              const info = getBadge(rule.badgeId);
              if (!info) return null;
              const ev = evaluateRule(rule, records, now);
              const periodDone =
                (rule.frequency === "daily" || rule.frequency === "weekly") &&
                ev.isCompletedForCurrentPeriod;
              return (
                <article
                  key={rule.id}
                  aria-label={info.name}
                  className={`surface-card rounded-2xl p-4 space-y-3 ${
                    ev.isAchievementCompleted ? "border-emerald-500/40" : ""
                  }`}
                >
                  <div>
                    <h3 className="font-semibold text-sm">{info.name}</h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">{info.description}</p>
                    <p className="text-[10px] text-[var(--text-muted)] mt-1">
                      {CONFIDENCE_LABEL[info.confidence]}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span>
                        {Math.min(ev.currentProgress, ev.targetValue)} / {ev.targetValue}
                      </span>
                      {ev.currentStreak > 0 && !ev.isAchievementCompleted && (
                        <Flame className="w-3.5 h-3.5 text-amber-400" />
                      )}
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        className={`h-full ${
                          ev.isAchievementCompleted ? "bg-emerald-500" : "bg-[var(--accent)]"
                        }`}
                        style={{ width: `${ev.progressPercentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    {ev.isAchievementCompleted ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Earned
                      </span>
                    ) : (
                      <button
                        disabled={periodDone || info.confidence === "unknown"}
                        onClick={async () => report(await completeActivity(rule.id))}
                        className="px-2.5 py-1.5 rounded-lg font-semibold bg-[var(--accent-soft)] text-[var(--accent)] disabled:opacity-40"
                      >
                        {periodDone ? "Done for now" : "Log it"}
                      </button>
                    )}
                    {(!ev.isAchievementCompleted || rule.earnedAt) && (
                      <button
                        onClick={async () =>
                          report(
                            await updateRules([rule.id], {
                              earnedAt: rule.earnedAt ? null : new Date().toISOString(),
                            })
                          )
                        }
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] underline"
                      >
                        {rule.earnedAt ? "Undo" : "I already have it"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}

export default function BadgesPage() {
  return (
    <AuthGuard>
      <AppShell>
        <BadgesContent />
      </AppShell>
    </AuthGuard>
  );
}
