"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { Award, Check } from "lucide-react";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { rewardSummary } from "@/lib/engine";

export function RewardTracker() {
  const { challenges, records } = useStreakPilot();
  const summary = useMemo(
    () => rewardSummary(challenges.flatMap((c) => c.rules), records),
    [challenges, records]
  );

  if (summary.total === 0) return null;

  return (
    <div className="surface-card rounded-3xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Award className="w-4 h-4 text-[var(--accent)]" />
          Builder Center Rewards
        </h2>
        <Link href="/badges" className="text-xs font-semibold text-[var(--accent)] hover:underline">
          {summary.earned}/{summary.total} badges
        </Link>
      </div>

      <div className="w-full h-3 rounded-full bg-[var(--border-strong)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)]"
          style={{ width: `${Math.round((summary.earned / summary.total) * 100)}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        {summary.tiers.map((tier) => (
          <div
            key={tier.badges}
            className={`elevated-card rounded-2xl p-3 ${
              tier.reached ? "!border-[var(--success)]" : ""
            }`}
          >
            <p className="text-lg font-bold flex items-center justify-center gap-1">
              {tier.reached && <Check className="w-4 h-4 text-[var(--success)]" />}
              {tier.badges}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">{tier.reward}</p>
            <p className="text-[11px] mt-1 text-[var(--text-muted)]">
              {tier.reached
                ? "Reached"
                : tier.earliestDate === DateTime.utc().toFormat("yyyy-MM-dd")
                  ? "Possible today"
                  : tier.earliestDate
                    ? `Earliest ${DateTime.fromISO(tier.earliestDate).toFormat("d MMM")}`
                    : "No estimate yet"}
            </p>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-[var(--text-muted)]">
        Manual tracker. Dates assume you miss nothing. Confirm badges and rewards on AWS Builder
        Center.
      </p>
    </div>
  );
}
