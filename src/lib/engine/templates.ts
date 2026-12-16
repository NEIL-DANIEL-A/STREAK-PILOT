import { BADGE_CHECKED_AT, BADGE_SOURCE_URL, BADGE_TEMPLATE_ID, badgeRules } from "./badges";
import type { ChallengeRule } from "./types";

export interface ChallengeTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  sourceUrl: string;
  version: string;
  verificationStatus: "verified" | "requires_user_verification";
  lastVerifiedAt: string;
  defaultTimezone: string;
  /** The programme dictates the reset clock, so the user's timezone must not replace it. */
  fixedTimezone?: boolean;
  rules: Omit<ChallengeRule, "id" | "challengeId" | "startDate">[];
}

/** Data-driven challenge templates. */
export const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  {
    id: BADGE_TEMPLATE_ID,
    name: "AWS Builder Center Student Rewards",
    description:
      "All 21 Builder Center badges with the 7, 14 and 21 badge rewards. One check-in counts toward every badge it applies to. Some requirements are unconfirmed and marked as such.",
    category: "Community & Cloud",
    sourceUrl: BADGE_SOURCE_URL,
    version: "2026.12",
    verificationStatus: "requires_user_verification",
    lastVerifiedAt: BADGE_CHECKED_AT,
    defaultTimezone: "UTC",
    fixedTimezone: true,
    rules: badgeRules(),
  },
  {
    id: "tpl-100-days-of-code",
    name: "100 Days of Code",
    description: "Code for at least 1 hour every day for 100 consecutive days in your local timezone.",
    category: "Coding Challenge",
    sourceUrl: "https://www.100daysofcode.com/",
    version: "1.0",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-15",
    defaultTimezone: "UTC",
    rules: [
      {
        title: "Daily Coding Session (1h+)",
        description: "Log at least 1 hour of focused coding and push a commit.",
        ruleType: "DAILY_STREAK",
        frequency: "daily",
        requiredActivity: "coding_session",
        targetValue: 100,
        timezone: "UTC",
        dailyResetHour: 0,
        reminderConfig: { enabled: true, advanceHours: 4, dailyHour: 20 },
      },
      {
        title: "Weekly Project Retrospective",
        description: "Write a short summary of what you built this week.",
        ruleType: "WEEKLY_STREAK",
        frequency: "weekly",
        requiredActivity: "weekly_retro",
        targetValue: 14,
        timezone: "UTC",
        weekStartDay: 1,
        reminderConfig: { enabled: true, advanceHours: 24 },
      },
    ],
  },
  {
    id: "tpl-aws-cert-prep",
    name: "AWS Certification 30-Day Sprint",
    description: "Structured daily study and weekly practice exam cadence for AWS certification.",
    category: "Certification",
    sourceUrl: "https://aws.amazon.com/certification/",
    version: "1.0",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-15",
    defaultTimezone: "UTC",
    rules: [
      {
        title: "Daily Study Module",
        description: "Complete at least one AWS Skill Builder or documentation module.",
        ruleType: "DAILY_STREAK",
        frequency: "daily",
        requiredActivity: "study_module",
        targetValue: 30,
        timezone: "UTC",
        dailyResetHour: 0,
        reminderConfig: { enabled: true, advanceHours: 5, dailyHour: 19 },
      },
      {
        title: "Weekly Practice Exam",
        description: "Complete a timed practice test and review weak domains.",
        ruleType: "CONSECUTIVE_WEEKLY",
        frequency: "weekly",
        requiredActivity: "practice_exam",
        targetValue: 4,
        requiredConsecutivePeriods: 4,
        timezone: "UTC",
        weekStartDay: 1,
        reminderConfig: { enabled: true, advanceHours: 24 },
      },
    ],
  },
];
