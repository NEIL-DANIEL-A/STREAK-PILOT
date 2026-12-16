"use client";

import { RotateCcw } from "lucide-react";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { brokenStreaks, getBadge } from "@/lib/engine";

export function StreakResetNotice() {
  const { challenges, records } = useStreakPilot();
  const broken = brokenStreaks(
    challenges.filter((c) => c.status === "active").flatMap((c) => c.rules),
    records
  );
  if (broken.length === 0) return null;

  return (
    <div role="status" className="surface-card rounded-2xl p-4 space-y-2 border-red-500/40">
      {broken.map(({ rule, lost }) => {
        const unit = rule.frequency === "weekly" ? "week" : "day";
        return (
          <p key={rule.id} className="flex items-start gap-2 text-xs">
            <RotateCcw className="w-3.5 h-3.5 mt-0.5 shrink-0 text-red-400" />
            <span>
              <strong>{getBadge(rule.badgeId)?.name}</strong> is back to {unit} 1. Your {lost}-
              {unit} streak ended because a {unit} was not ticked.
            </span>
          </p>
        );
      })}
    </div>
  );
}
