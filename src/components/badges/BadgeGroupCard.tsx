"use client";

import React, { useState } from "react";
import {
  BookOpen,
  CalendarCheck,
  Check,
  Heart,
  Lightbulb,
  ListChecks,
  PenLine,
  Plus,
  Undo2,
  UserRound,
  Vote,
  type LucideIcon,
} from "lucide-react";
import { Ring } from "@/components/ui/Ring";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import {
  evaluateRule,
  getBadge,
  progressPatch,
  type ChallengeRule,
} from "@/lib/engine";

export interface BadgeGroup {
  title: string;
  icon: LucideIcon;
  badgeIds: string[];
  /** Set for activities that add up over time, which get a number input. */
  counter?: { activity: string; unit: string };
}

export const BADGE_GROUPS: BadgeGroup[] = [
  {
    title: "Visit streak",
    icon: CalendarCheck,
    badgeIds: ["visit-7", "visit-30", "visit-45", "visit-90"],
    counter: { activity: "visit", unit: "days" },
  },
  {
    title: "Like streak",
    icon: Heart,
    badgeIds: ["like-7", "like-30", "like-45", "like-90"],
    counter: { activity: "like", unit: "days" },
  },
  {
    title: "Reading",
    icon: BookOpen,
    badgeIds: ["read-10", "read-20"],
    counter: { activity: "read_article", unit: "articles" },
  },
  {
    title: "Publishing",
    icon: PenLine,
    badgeIds: ["publish-4", "first-article"],
    counter: { activity: "publish_article", unit: "weeks" },
  },
  {
    title: "Polls",
    icon: ListChecks,
    badgeIds: ["check-single", "check-double"],
    counter: { activity: "poll_vote", unit: "weeks" },
  },
  {
    title: "Weekly wish votes",
    icon: Vote,
    badgeIds: ["wish-vote-4"],
    counter: { activity: "wish_vote", unit: "weeks" },
  },
  {
    title: "Your wishes",
    icon: Lightbulb,
    badgeIds: ["idea-influencer", "first-wish"],
    counter: { activity: "wish_vote_received", unit: "votes" },
  },
  {
    title: "Profile and community",
    icon: UserRound,
    badgeIds: ["hello-world", "photo-finisher", "discussion-debut", "mobile-app"],
  },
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
  const { records, completeActivity, uncompleteActivity, updateRules } = useStreakPilot();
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
  const undoLabel = main?.frequency === "daily" ? "Undo today" : "Undo this week";
  const Icon = group.icon;
  // Few badges, or no number box above them: lay each tile out sideways.
  const wide = members.length <= 2 || !group.counter;
  const columns =
    members.length === 1
      ? "grid-cols-1"
      : wide
        ? "grid-cols-2"
        : "grid-cols-2 sm:grid-cols-4";

  return (
    <section aria-label={group.title} className="surface-card rounded-3xl p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid w-10 h-10 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon className="w-5 h-5" />
        </span>
        <h2 className="font-semibold text-base flex-1">{group.title}</h2>
      </div>

      {main && group.counter && (
        <form onSubmit={save} className="flex flex-wrap items-center gap-2">
          <input
            type="number"
            min={0}
            max={400}
            aria-label={`${group.title}: current ${group.counter.unit}`}
            value={draft ?? String(value)}
            onChange={(e) => setDraft(e.target.value)}
            className="field w-24 !rounded-xl text-2xl font-bold tabular-nums"
          />
          <span className="text-xs text-[var(--text-muted)]">{group.counter.unit}</span>
          {draft !== null && draft !== String(value) ? (
            <button type="submit" className="btn-primary ml-auto px-4 py-2 rounded-xl text-xs">
              Save
            </button>
          ) : done ? (
            <button
              type="button"
              onClick={async () => report(await uncompleteActivity(main.id))}
              className="btn-glass ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs"
            >
              <Undo2 className="w-3.5 h-3.5" />
              {undoLabel}
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => report(await completeActivity(main.id))}
              className="btn-primary ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              {quickLabel}
            </button>
          )}
        </form>
      )}

      <ul className={`flex-1 grid gap-2 ${columns}`}>
        {members.map((rule) => {
          const info = getBadge(rule.badgeId)!;
          const status = evaluateRule(rule, records);
          const earned = status.isAchievementCompleted;
          const counts = info.ruleType !== "ONE_TIME";
          return (
            <li key={rule.id} className="flex">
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
                className={`w-full !opacity-100 flex items-center justify-center rounded-2xl px-2 py-3 elevated-card ${
                  wide ? "gap-3 text-left" : "flex-col gap-2 text-center"
                } ${
                  earned ? "!border-[var(--success)]" : ""
                }`}
              >
                <Ring
                  size={52}
                  percent={earned ? 100 : status.progressPercentage}
                  color={earned ? "var(--success)" : "var(--accent)"}
                >
                  {earned ? (
                    <Check className="w-5 h-5 text-[var(--success)]" />
                  ) : (
                    <span className="text-xs text-[var(--text-secondary)]">
                      {counts ? `${status.currentProgress}/${status.targetValue}` : ""}
                    </span>
                  )}
                </Ring>
                <span className={`leading-tight font-medium ${wide ? "text-xs" : "text-[11px]"}`}>{info.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
