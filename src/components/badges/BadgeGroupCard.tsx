"use client";

import React, { useState } from "react";
import { Check, Plus } from "lucide-react";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import {
  evaluateRule,
  getBadge,
  progressPatch,
  type ChallengeRule,
} from "@/lib/engine";

export interface BadgeGroup {
  title: string;
  badgeIds: string[];
  /** Set for activities that add up over time, which get a number input. */
  counter?: { activity: string; unit: string };
}

export const BADGE_GROUPS: BadgeGroup[] = [
  {
    title: "Visit streak",
    badgeIds: ["visit-7", "visit-30", "visit-45", "visit-90"],
    counter: { activity: "visit", unit: "days" },
  },
  {
    title: "Like streak",
    badgeIds: ["like-7", "like-30", "like-45", "like-90"],
    counter: { activity: "like", unit: "days" },
  },
  {
    title: "Reading",
    badgeIds: ["read-10", "read-20"],
    counter: { activity: "read_article", unit: "articles" },
  },
  {
    title: "Weekly wish votes",
    badgeIds: ["wish-vote-4"],
    counter: { activity: "wish_vote", unit: "weeks" },
  },
  {
    title: "Publishing",
    badgeIds: ["publish-4", "first-article"],
    counter: { activity: "publish_article", unit: "weeks" },
  },
  {
    title: "Your wishes",
    badgeIds: ["idea-influencer", "first-wish"],
    counter: { activity: "wish_vote_received", unit: "votes" },
  },
  {
    title: "Profile and community",
    badgeIds: ["hello-world", "photo-finisher", "discussion-debut", "mobile-app"],
  },
  { title: "Not identified yet", badgeIds: ["check-single", "check-double"] },
];

export function BadgeGroupCard({
  group,
  rules,
  onError,
}: {
  group: BadgeGroup;
  rules: ChallengeRule[];
  onError: (message: string | null) => void;
}) {
  const { records, completeActivity, updateRules } = useStreakPilot();
  const [draft, setDraft] = useState<string | null>(null);

  const members = group.badgeIds
    .map((id) => rules.find((r) => r.badgeId === id))
    .filter((r): r is ChallengeRule => Boolean(r));
  const counted = group.counter
    ? members.filter((r) => r.requiredActivity === group.counter!.activity && r.frequency !== "once")
    : [];
  // The longest tier carries the activity's current streak or total.
  const main = [...counted].sort((a, b) => b.targetValue - a.targetValue)[0];
  const ev = main ? evaluateRule(main, records) : null;
  const streak = main?.frequency === "daily" || main?.frequency === "weekly";
  const value = ev ? (streak ? ev.currentStreak : ev.totalCompletions) : 0;
  const done = Boolean(streak && ev?.isCompletedForCurrentPeriod);

  const report = (res: { ok: boolean; error?: string }) =>
    onError(res.ok ? null : res.error || "Could not save. Please try again.");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draft === null || !main) return;
    report(
      await updateRules(
        counted.map((r) => r.id),
        (rule) => progressPatch(rule, Number(draft), done, records)
      )
    );
    setDraft(null);
  };

  const quickLabel = !streak
    ? "Add 1"
    : main?.frequency === "daily"
      ? "Done today"
      : "Done this week";

  return (
    <section aria-label={group.title} className="surface-card rounded-2xl p-4 space-y-3">
      <h2 className="font-semibold text-base">{group.title}</h2>

      {main && group.counter && (
        <form onSubmit={save} className="flex flex-wrap items-center gap-2 text-sm">
          <input
            type="number"
            min={0}
            max={400}
            aria-label={`${group.title}: current ${group.counter.unit}`}
            value={draft ?? String(value)}
            onChange={(e) => setDraft(e.target.value)}
            className="field w-20"
          />
          <span className="text-xs text-[var(--text-muted)]">{group.counter.unit}</span>
          {draft !== null && draft !== String(value) ? (
            <button type="submit" className="btn-primary ml-auto px-3 py-1.5 rounded-lg text-xs">
              Save
            </button>
          ) : (
            <button
              type="button"
              disabled={done}
              onClick={async () => report(await completeActivity(main.id))}
              className="elevated-card ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold"
            >
              {done ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {quickLabel}
            </button>
          )}
        </form>
      )}

      <ul className="space-y-1.5">
        {members.map((rule) => {
          const info = getBadge(rule.badgeId)!;
          const status = evaluateRule(rule, records);
          const earned = status.isAchievementCompleted;
          return (
            <li key={rule.id}>
              <button
                type="button"
                aria-pressed={earned}
                // Earned through check-ins: nothing to toggle.
                disabled={earned && !rule.earnedAt}
                title={info.description}
                onClick={async () =>
                  report(
                    await updateRules([rule.id], {
                      earnedAt: rule.earnedAt ? null : new Date().toISOString(),
                    })
                  )
                }
                className={`w-full !opacity-100 flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs elevated-card ${
                  earned ? "!border-[var(--success)]" : ""
                }`}
              >
                <span
                  className={`w-4 h-4 shrink-0 rounded-full border flex items-center justify-center ${
                    earned
                      ? "bg-[var(--success)] border-[var(--success)] text-[var(--bg-primary)]"
                      : "border-[var(--border-strong)]"
                  }`}
                >
                  {earned && <Check className="w-3 h-3" />}
                </span>
                <span className="flex-1">{info.name}</span>
                {!earned && info.ruleType !== "ONE_TIME" && (
                  <span className="text-[var(--text-muted)]">
                    {status.currentProgress}/{status.targetValue}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
