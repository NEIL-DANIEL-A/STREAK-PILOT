"use client";

import React, { useState } from "react";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import {
  checkInPatch,
  CONFIDENCE_LABEL,
  evaluateRule,
  getBadge,
  needsCheckIn,
  type ChallengeRule,
} from "@/lib/engine";

/** One question per activity that builds up over time. */
const QUESTIONS = [
  { activity: "visit", label: "Visit streak", unit: "days", period: "today" },
  { activity: "like", label: "Like streak", unit: "days", period: "today" },
  { activity: "wish_vote", label: "Wish vote streak", unit: "weeks", period: "this week" },
  { activity: "publish_article", label: "Publishing streak", unit: "weeks", period: "this week" },
  { activity: "read_article", label: "Articles read", unit: "articles", period: null },
  { activity: "wish_vote_received", label: "Votes on your wishes", unit: "votes", period: null },
];

/** Asks where the user stands on all the badges, so tracking starts from there. */
export function CheckInForm({ onDone }: { onDone: () => void }) {
  const { challenges, records, updateRules } = useStreakPilot();
  const rules = challenges.flatMap((c) => c.rules).filter((r) => r.badgeId);
  const firstTime = needsCheckIn(rules);

  // The longest tier of an activity, which carries its current streak or total.
  const ruleFor = (activity: string): ChallengeRule | undefined =>
    rules
      .filter((r) => r.requiredActivity === activity && r.frequency !== "once")
      .sort((a, b) => b.targetValue - a.targetValue)[0];

  const [counts, setCounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      QUESTIONS.map(({ activity, period }) => {
        const rule = ruleFor(activity);
        if (!rule) return [activity, "0"];
        const ev = evaluateRule(rule, records);
        return [activity, String(period ? ev.currentStreak : ev.totalCompletions)];
      })
    )
  );
  const [doneNow, setDoneNow] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      QUESTIONS.map(({ activity }) => {
        const rule = ruleFor(activity);
        return [activity, rule ? evaluateRule(rule, records).isCompletedForCurrentPeriod : false];
      })
    )
  );
  const [earned, setEarned] = useState<Set<string>>(
    () =>
      new Set(
        rules
          .filter((r) => evaluateRule(r, records).isAchievementCompleted)
          .map((r) => r.badgeId!)
      )
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (badgeId: string) =>
    setEarned((prev) => {
      const next = new Set(prev);
      if (!next.delete(badgeId)) next.add(badgeId);
      return next;
    });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const answers = {
      counts: Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Number(v)])),
      doneNow,
      earned,
    };
    const res = await updateRules(
      rules.map((r) => r.id),
      (rule) => checkInPatch(rule, answers, records)
    );
    setSaving(false);
    if (res.ok) onDone();
    else setError(res.error || "Could not save. Please try again.");
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <section className="surface-card rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold text-base">Where are you now?</h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Check your Builder Center profile and copy your progress here. Leave 0 if you have not
          started. From then on, tick each task here after you do it.
        </p>
        {QUESTIONS.map(({ activity, label, unit, period }) => (
          <div key={activity} className="flex flex-wrap items-center gap-2 text-xs">
            <label className="w-36 font-medium" htmlFor={`now-${activity}`}>
              {label}
            </label>
            <input
              id={`now-${activity}`}
              type="number"
              min={0}
              max={400}
              value={counts[activity]}
              onChange={(e) => setCounts((prev) => ({ ...prev, [activity]: e.target.value }))}
              className="w-20 px-2 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)]"
            />
            <span className="text-[var(--text-muted)] w-14">{unit}</span>
            {period && (
              <label className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  aria-label={`${label} includes ${period}`}
                  checked={doneNow[activity]}
                  onChange={(e) =>
                    setDoneNow((prev) => ({ ...prev, [activity]: e.target.checked }))
                  }
                />
                includes {period}
              </label>
            )}
          </div>
        ))}
      </section>

      <section className="surface-card rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold text-base">Which badges do you already have?</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {rules.map((rule) => {
            const info = getBadge(rule.badgeId);
            if (!info) return null;
            return (
              <label key={rule.id} className="elevated-card rounded-xl p-3 flex gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={earned.has(info.id)}
                  onChange={() => toggle(info.id)}
                />
                <span>
                  <span className="font-semibold block">{info.name}</span>
                  {info.confidence === "unknown" && (
                    <span className="text-[var(--text-muted)]">
                      {CONFIDENCE_LABEL[info.confidence]}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </section>

      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent)] text-slate-950 disabled:opacity-40"
        >
          {firstTime ? "Start tracking" : "Save changes"}
        </button>
        {!firstTime && (
          <button type="button" onClick={onDone} className="text-xs underline">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
