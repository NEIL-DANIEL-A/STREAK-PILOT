"use client";

import { useMemo } from "react";
import { DateTime } from "luxon";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { rewardSummary, type RewardTierStatus } from "@/lib/engine";

export function useRewards() {
  const { challenges, records } = useStreakPilot();
  return useMemo(
    () => rewardSummary(challenges.flatMap((c) => c.rules), records),
    [challenges, records]
  );
}

/** "6 to go for $20 more AWS credits" */
export function nextRewardText({ earned, tiers }: ReturnType<typeof useRewards>): string {
  const next = tiers.find((t) => !t.reached);
  return next ? `${next.badges - earned} to go for ${next.reward}` : "Every reward reached";
}

function estimate(tier: RewardTierStatus): string {
  if (tier.reached) return "Reached";
  if (!tier.earliestDate) return "No estimate yet";
  if (tier.earliestDate === DateTime.utc().toFormat("yyyy-MM-dd")) return "Possible today";
  return `Earliest ${DateTime.fromISO(tier.earliestDate).toFormat("d MMM")}`;
}

export function RewardTracker() {
  const { total, tiers } = useRewards();
  if (total === 0) return null;

  return (
    <section>
      <h2 className="heading">Rewards</h2>
      <ul className="mt-4 grid sm:grid-cols-3 gap-x-6">
        {tiers.map((tier) => (
          <li
            key={tier.badges}
            className={`border-t-4 py-4 ${tier.reached ? "border-[var(--fill)]" : "border-[var(--empty)]"}`}
          >
            <p className="text-lg font-semibold">{tier.reward}</p>
            <p className="note">
              {tier.badges} badges. {estimate(tier)}
            </p>
          </li>
        ))}
      </ul>
      <p className="note mt-2">
        Dates assume you miss nothing. AWS Builder Center confirms badges and rewards.
      </p>
    </section>
  );
}
