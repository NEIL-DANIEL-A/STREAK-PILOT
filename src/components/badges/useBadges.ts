import { useMemo } from "react";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { evaluateRule, getBadge, type BadgeDefinition } from "@/lib/engine";

export const UNIT: Record<string, string> = {
  daily: "days",
  weekly: "weeks",
  flexible: "articles",
};

export interface BadgeStanding {
  ruleId: string;
  badge: BadgeDefinition;
  earned: boolean;
  /** 0 to 1. */
  progress: number;
  /** "Earned", "12 of 30 days", or what to do for a one-off badge. */
  text: string;
}

/** Where the user stands on every badge: earned first, then the closest ones. */
export function useBadges(): BadgeStanding[] {
  const { challenges, records } = useStreakPilot();

  return useMemo(
    () =>
      challenges
        .flatMap((c) => c.rules)
        .flatMap((rule): BadgeStanding[] => {
          const badge = getBadge(rule.badgeId);
          if (!badge) return [];
          const ev = evaluateRule(rule, records);
          const earned = ev.isAchievementCompleted;
          const unit = badge.activity === "wish_vote_received" ? "votes" : UNIT[badge.frequency];
          return [
            {
              ruleId: rule.id,
              badge,
              earned,
              progress: earned ? 1 : ev.progressPercentage / 100,
              text: earned
                ? "Earned"
                : badge.ruleType === "ONE_TIME"
                  ? badge.action
                  : `${ev.currentProgress} of ${ev.targetValue} ${unit}`,
            },
          ];
        })
        .sort((a, b) => Number(b.earned) - Number(a.earned) || b.progress - a.progress),
    [challenges, records]
  );
}
