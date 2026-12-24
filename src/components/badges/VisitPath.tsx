"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { evaluateRule, type ChallengeRule } from "@/lib/engine";

const DAYS = Array.from({ length: 90 }, (_, i) => i + 1);

/** The visit streak as a headline and a path of 90 days with the badges on it. */
export function VisitPath({ rules }: { rules: ChallengeRule[] }) {
  const { records } = useStreakPilot();
  const tiers = rules
    .filter((r) => r.requiredActivity === "visit")
    .sort((a, b) => a.targetValue - b.targetValue)
    .map((r) => ({ days: r.targetValue, ev: evaluateRule(r, records) }));
  if (tiers.length === 0) return null;

  const streak = tiers[tiers.length - 1].ev.currentStreak;
  const next = tiers.find((t) => !t.ev.isAchievementCompleted);
  const title =
    streak === 0
      ? "Start a streak today"
      : streak === 1
        ? "1 day so far"
        : `${streak} days straight`;

  return (
    <section aria-label="Visit streak">
      <PageHeader
        title={title}
        note={
          next
            ? `${Math.max(1, next.days - streak)} more to the ${next.days}-day badge`
            : "Every visit badge earned"
        }
      />
      <div
        role="img"
        aria-label={`Day ${streak} on the visit path. Badges at ${tiers.map((t) => t.days).join(", ")} days.`}
        className="mt-5 md:mt-7 grid grid-cols-10 md:grid-cols-[repeat(18,minmax(0,1fr))] gap-[5px] md:gap-2"
      >
        {DAYS.map((day) => {
          const tier = tiers.find((t) => t.days === day);
          const color = tier
            ? tier.ev.isAchievementCompleted || day <= streak
              ? "bg-[var(--fill-deep)] text-white"
              : "bg-[var(--text)] text-[var(--bg)]"
            : day <= streak
              ? "bg-[var(--fill)]"
              : "bg-[var(--empty)]";
          return (
            <span
              key={day}
              className={`grid aspect-square place-items-center rounded-[22%] text-[0.9375rem] font-bold transition-colors ${color}`}
            >
              {tier && day}
            </span>
          );
        })}
      </div>
    </section>
  );
}
