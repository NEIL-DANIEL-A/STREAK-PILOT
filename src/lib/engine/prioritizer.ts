import { activeTierRules, getBadge } from "./badges";
import { evaluateRule } from "./evaluator";
import type {
  ActivityRecord,
  ChallengeRule,
  PrioritizedTask,
  TaskPriority,
} from "./types";

export interface ChallengeWithRules {
  id: string;
  name: string;
  status: "active" | "paused" | "completed" | "archived";
  rules: ChallengeRule[];
}

/**
 * Deterministic, rule-based urgency and prioritization engine.
 * Ranks incomplete activities by:
 * 1. Approaching deadline (hours remaining)
 * 2. Active streak at risk
 * 3. Qualifying period nearly over
 * 4. Milestone proximity
 */
export function prioritizeTasks(
  challenges: ChallengeWithRules[],
  records: ActivityRecord[],
  now: Date = new Date()
): PrioritizedTask[] {
  const tasks: PrioritizedTask[] = [];

  for (const challenge of challenges) {
    if (challenge.status !== "active") continue;

    for (const rule of activeTierRules(challenge.rules, records, now)) {
      const evaluation = evaluateRule(rule, records, now);
      if (evaluation.isAchievementCompleted) continue;

      const dueMs = evaluation.nextDueAt
        ? new Date(evaluation.nextDueAt).getTime() - now.getTime()
        : null;
      const hoursRemaining =
        dueMs !== null ? Math.max(0, Math.round((dueMs / 3_600_000) * 10) / 10) : null;

      let score = 20;
      const reasons: string[] = [];
      const badge = getBadge(rule.badgeId);

      if (evaluation.isCompletedForCurrentPeriod) {
        score = 5;
        reasons.push("Completed for the current period.");
      } else {
        if (evaluation.streakAtRisk) {
          score += 35;
          reasons.push(
            `Your ${evaluation.currentStreak}-${
              rule.ruleType === "DAILY_STREAK" ? "day" : "week"
            } streak is at risk if not completed before reset.`
          );
        }

        if (hoursRemaining !== null) {
          if (hoursRemaining <= 3) {
            score += 40;
            reasons.push(`Deadline in ${hoursRemaining}h before ${rule.timezone} reset.`);
          } else if (hoursRemaining <= 12) {
            score += 25;
            reasons.push(`Due in ${hoursRemaining}h (${rule.timezone}).`);
          } else if (hoursRemaining <= 36) {
            score += 15;
            reasons.push(`Due within ${Math.ceil(hoursRemaining)}h.`);
          }
        }

        if (
          rule.ruleType === "WEEKLY_STREAK" ||
          rule.ruleType === "CONSECUTIVE_WEEKLY"
        ) {
          score += 10;
          if (reasons.length === 0) {
            reasons.push(
              `Complete this weekly activity before the weekly reset. No qualifying entry recorded yet.`
            );
          }
        }

        if (
          evaluation.nextMilestone !== null &&
          evaluation.nextMilestone - evaluation.currentProgress <= 2
        ) {
          score += 10;
          reasons.push(
            `Only ${evaluation.nextMilestone - evaluation.currentProgress} away from milestone (${evaluation.nextMilestone}).`
          );
        }

        if (reasons.length === 0) {
          reasons.push(`Scheduled ${rule.frequency} activity.`);
        }
      }

      if (badge) reasons.unshift(`Next badge: ${badge.name}.`);

      const priority: TaskPriority =
        score >= 75
          ? "critical"
          : score >= 50
            ? "high"
            : score >= 30
              ? "medium"
              : "low";

      tasks.push({
        achievementId: rule.id,
        challengeId: challenge.id,
        challengeName: challenge.name,
        title: badge?.action ?? rule.title,
        description: rule.description,
        ruleType: rule.ruleType,
        priority,
        priorityScore: Math.min(100, score),
        reason: reasons.join(" "),
        dueAt: evaluation.nextDueAt,
        hoursRemaining,
        streakAtRisk: evaluation.streakAtRisk,
        isCompleted: evaluation.isCompletedForCurrentPeriod,
        currentStreak: evaluation.currentStreak,
        progressPercentage: evaluation.progressPercentage,
        timezone: rule.timezone,
      });
    }
  }

  return tasks.sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
    return b.priorityScore - a.priorityScore;
  });
}
