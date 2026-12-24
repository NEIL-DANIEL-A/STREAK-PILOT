"use client";

import { useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { Check, ExternalLink } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { BadgeTile } from "@/components/badges/BadgeTile";
import { nextRewardText, useRewards } from "@/components/badges/RewardTracker";
import { StreakResetNotice } from "@/components/badges/StreakResetNotice";
import { UNIT, useBadges } from "@/components/badges/useBadges";
import { VisitPath } from "@/components/badges/VisitPath";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import {
  activeTierRules,
  BADGE_SOURCE_URL,
  evaluateRule,
  getBadge,
  getDailyPeriodWindow,
  needsCheckIn,
} from "@/lib/engine";

/** What runs out soonest comes first. */
const ORDER = ["daily", "weekly", "flexible"];

function TodayContent() {
  const { challenges, records, completeActivity, uncompleteActivity } = useStreakPilot();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const badges = useBadges();
  const rewards = useRewards();

  const rules = challenges.flatMap((c) => c.rules);
  const tasks = activeTierRules(rules, records).sort(
    (a, b) => ORDER.indexOf(a.frequency) - ORDER.indexOf(b.frequency)
  );
  const resets = DateTime.fromISO(getDailyPeriodWindow(new Date(), "UTC").endUtc)
    .toLocal()
    .toFormat("h:mm a");

  const doneCount = tasks.filter((r) => evaluateRule(r, records).isCompletedForCurrentPeriod).length;
  const ready = rules.length > 0 && !needsCheckIn(rules);

  const tick = async (id: string, label: string) => {
    setBusy(id);
    const res = await completeActivity(id);
    setBusy(null);
    setMessage(res.ok ? `Recorded completion for "${label}"` : res.error || "Could not save");
  };

  const untick = async (id: string, label: string) => {
    setBusy(id);
    const res = await uncompleteActivity(id);
    setBusy(null);
    setMessage(res.ok ? `Removed the tick for "${label}"` : res.error || "Could not undo");
  };

  if (!ready) {
    return (
      <div className="space-y-6">
        <PageHeader title="Where are you now?" />
        <p className="text-lg text-[var(--text-secondary)]">
          Tell us which badges and streaks you already have, and tracking starts from there.
        </p>
        <Link href="/badges" className="btn btn-primary">
          Do the badge check-in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-10 md:space-y-13">
      <VisitPath rules={rules} />
      <StreakResetNotice />

      <section>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h2 className="heading">Today</h2>
          <div className="flex items-center gap-3 sm:gap-5">
            <span className="font-semibold text-[var(--accent)]">
              {doneCount} of {tasks.length} done
            </span>
            <a
              href={new URL(BADGE_SOURCE_URL).origin}
              target="_blank"
              rel="noreferrer"
              className="btn max-sm:px-4"
            >
              Builder Center <ExternalLink className="size-4" />
            </a>
          </div>
        </div>

        {tasks.length === 0 ? (
          <p className="mt-4 text-lg">Every daily and weekly badge is earned.</p>
        ) : (
          <ul className="mt-2 grid lg:grid-cols-2 gap-x-14">
            {tasks.map((rule) => {
              const info = getBadge(rule.badgeId);
              const label = info?.action ?? rule.title;
              const ev = evaluateRule(rule, records);
              const done = ev.isCompletedForCurrentPeriod;
              return (
                <li key={rule.id} className="border-b border-[var(--line)]">
                  <button
                    onClick={() => (done ? untick : tick)(rule.id, label)}
                    disabled={busy === rule.id}
                    aria-label={done ? `Undo ${label}` : `Mark ${label} complete`}
                    aria-describedby={`progress-${rule.id}`}
                    className="flex w-full items-center gap-4.5 py-4.5 text-left"
                  >
                    <BadgeTile
                      badgeId={rule.badgeId ?? ""}
                      progress={ev.currentProgress / ev.targetValue}
                      className="w-19 shrink-0"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[1.1875rem] leading-tight font-semibold">
                        {label}
                      </span>
                      <span
                        id={`progress-${rule.id}`}
                        className="mt-1 block text-[var(--text-secondary)]"
                      >
                        {ev.currentProgress} of {ev.targetValue} {UNIT[rule.frequency]}
                      </span>
                    </span>
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-full border-2 ${
                        done
                          ? "border-[#8b2be0] bg-[#8b2be0] text-white"
                          : "border-[var(--control)] text-transparent"
                      }`}
                    >
                      <Check className="size-5" strokeWidth={3} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <p role="status" className="note mt-4">
          {message ?? `Resets at ${resets} your time. Tap again to undo.`}
        </p>
      </section>

      <section className="flex flex-col lg:flex-row lg:items-center gap-x-9 gap-y-4">
        <div className="lg:flex-1">
          <h2 className="heading">
            {rewards.earned} of {rewards.total} badges
          </h2>
          <p className="mt-1 text-[var(--text-secondary)]">
            {nextRewardText(rewards)}.{" "}
            <Link href="/badges" className="link">
              See them all
            </Link>
          </p>
        </div>
        <div className="lg:flex-[1.4] grid grid-cols-4 sm:grid-cols-8 gap-3">
          {badges.slice(0, 8).map(({ badge, progress }) => (
            <BadgeTile key={badge.id} badgeId={badge.id} progress={progress} />
          ))}
        </div>
      </section>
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
