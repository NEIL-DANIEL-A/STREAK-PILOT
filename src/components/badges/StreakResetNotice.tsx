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
    <div role="status" className="space-y-2">
      {broken.map(({ rule, lost }) => {
        const unit = rule.frequency === "weekly" ? "week" : "day";
        return (
          <p key={rule.id} className="flex items-start gap-2.5">
            <RotateCcw className="size-5 mt-0.5 shrink-0 text-[var(--danger)]" />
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
