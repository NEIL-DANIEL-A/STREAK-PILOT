"use client";

import React, { useState } from "react";
import { BadgeTile } from "@/components/badges/BadgeTile";
import { PageHeader } from "@/components/layout/PageHeader";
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
  { activity: "poll_vote", label: "Poll vote streak", unit: "weeks", period: "this week" },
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
    <form onSubmit={save} className="space-y-12">
      <section>
        <PageHeader title="Where are you now?" />
        <p className="mt-4 max-w-2xl text-lg text-[var(--text-secondary)]">
          Copy your progress from your Builder Center profile. Leave 0 if you have not started.
          After this, tick each task here when you do it.
        </p>
        <div className="mt-6 max-w-2xl">
          {QUESTIONS.map(({ activity, label, unit, period }) => (
            <div
              key={activity}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--line)] py-3"
            >
              <label className="flex-1 basis-44 font-semibold" htmlFor={`now-${activity}`}>
                {label}
              </label>
              <span className="flex items-center gap-3">
                <input
                  id={`now-${activity}`}
                  type="number"
                  min={0}
                  max={400}
                  value={counts[activity]}
                  onChange={(e) => setCounts((prev) => ({ ...prev, [activity]: e.target.value }))}
                  className="field w-20"
                />
                <span className="note w-14">{unit}</span>
              </span>
              <span className="w-46">
                {period && (
                  <label className="flex min-h-11 items-center gap-2.5">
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
              </span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="heading">Which badges do you already have?</h2>
        <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8">
          {rules.map((rule) => {
            const info = getBadge(rule.badgeId);
            if (!info) return null;
            const has = earned.has(info.id);
            return (
              <label
                key={rule.id}
                className="flex cursor-pointer items-center gap-4 border-b border-[var(--line)] py-3"
              >
                <BadgeTile badgeId={info.id} progress={has ? 1 : 0} className="w-14 shrink-0" />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block font-semibold">{info.name}</span>
                  {info.confidence === "unknown" && (
                    <span className="note">{CONFIDENCE_LABEL[info.confidence]}</span>
                  )}
                </span>
                <input type="checkbox" checked={has} onChange={() => toggle(info.id)} />
              </label>
            );
          })}
        </div>
      </section>

      {error && (
        <p role="alert" className="text-[var(--danger)]">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn btn-primary">
          {firstTime ? "Start tracking" : "Save changes"}
        </button>
        {!firstTime && (
          <button type="button" onClick={onDone} className="btn">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
