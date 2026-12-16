"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { Award, ShieldAlert } from "lucide-react";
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
    <div className="surface-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Award className="w-4 h-4 text-[var(--accent)]" />
          Builder Center Rewards
        </h2>
        <Link href="/badges" className="text-xs font-semibold text-[var(--accent)] hover:underline">
          {summary.earned}/{summary.total} badges
        </Link>
      </div>

      <div className="w-full h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
        <div
          className="h-full bg-[var(--accent)] transition-all"
          style={{ width: `${Math.round((summary.earned / summary.total) * 100)}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        {summary.tiers.map((tier) => (
          <div
            key={tier.badges}
            className={`p-2 rounded-xl border ${
              tier.reached
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "elevated-card text-[var(--text-muted)]"
            }`}
          >
            <p className="font-semibold">{tier.badges} badges</p>
            <p className="text-[10px]">{tier.reward}</p>
            <p className="text-[10px] mt-1">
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

      <div className="rounded-xl p-3 bg-[var(--bg-elevated)] flex items-start gap-2 text-[11px] text-[var(--text-secondary)]">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          Manual tracker. Dates assume you miss nothing. Badges and rewards must be confirmed on
          AWS Builder Center.
        </span>
      </div>
    </div>
  );
}
