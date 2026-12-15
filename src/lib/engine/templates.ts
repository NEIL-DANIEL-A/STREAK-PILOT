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
  rules: Omit<ChallengeRule, "id" | "challengeId" | "startDate">[];
}

/**
 * Data-driven challenge templates.
 * Note: AWS Builder Center Student Rewards requirements are marked
 * `requires_user_verification` so users can customize or verify them against
 * the official AWS Builder Center page without modifying source code.
 */
export const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  {
    id: "tpl-aws-builder-student-rewards",
    name: "AWS Builder Center Student Rewards",
    description:
      "Configurable tracker for AWS Builder Center student community activities, daily engagement streaks, weekly polls, and reading milestones. Verify exact badge criteria on AWS Builder Center.",
    category: "Community & Cloud",
    sourceUrl: "https://community.aws/",
    version: "2026.1-configurable",
    verificationStatus: "requires_user_verification",
    lastVerifiedAt: "2026-12-15",
    defaultTimezone: "UTC",
    rules: [
      {
        title: "Daily Builder Center Login",
        description: "Sign in to AWS Builder Center once per UTC day.",
        ruleType: "DAILY_STREAK",
        frequency: "daily",
        requiredActivity: "daily_login",
        targetValue: 30,
        timezone: "UTC",
        dailyResetHour: 0,
        reminderConfig: { enabled: true, advanceHours: 6, dailyHour: 9 },
        verificationStatus: "requires_user_verification",
        sourceUrl: "https://community.aws/",
      },
      {
        title: "Daily Article Like",
        description: "Like at least one community article per UTC day.",
        ruleType: "DAILY_STREAK",
        frequency: "daily",
        requiredActivity: "daily_like",
        targetValue: 14,
        timezone: "UTC",
        dailyResetHour: 0,
        reminderConfig: { enabled: true, advanceHours: 6, dailyHour: 18 },
        verificationStatus: "requires_user_verification",
        sourceUrl: "https://community.aws/",
      },
      {
        title: "Weekly Featured Poll Vote",
        description: "Vote in the featured community poll before the weekly UTC reset.",
        ruleType: "CONSECUTIVE_WEEKLY",
        frequency: "weekly",
        requiredActivity: "weekly_poll",
        targetValue: 4,
        requiredConsecutivePeriods: 4,
        timezone: "UTC",
        weekStartDay: 1,
        dailyResetHour: 0,
        reminderConfig: { enabled: true, advanceHours: 24 },
        verificationStatus: "requires_user_verification",
        sourceUrl: "https://community.aws/",
      },
      {
        title: "Community Reading Milestone",
        description: "Read 20 AWS Builder Center articles.",
        ruleType: "CUMULATIVE_COUNT",
        frequency: "flexible",
        requiredActivity: "read_article",
        targetValue: 20,
        timezone: "UTC",
        reminderConfig: { enabled: true, advanceHours: 12 },
        verificationStatus: "requires_user_verification",
        sourceUrl: "https://community.aws/",
      },
      {
        title: "Publish Community Article",
        description: "Publish an original technical article on AWS Builder Center.",
        ruleType: "WEEKLY_STREAK",
        frequency: "weekly",
        requiredActivity: "publish_article",
        targetValue: 2,
        timezone: "UTC",
        weekStartDay: 1,
        reminderConfig: { enabled: true, advanceHours: 24 },
        verificationStatus: "requires_user_verification",
        sourceUrl: "https://community.aws/",
      },
      {
        title: "Complete Builder Profile",
        description: "One-time profile setup (avatar, bio, and interests).",
        ruleType: "ONE_TIME",
        frequency: "once",
        requiredActivity: "profile_setup",
        targetValue: 1,
        timezone: "UTC",
        reminderConfig: { enabled: false },
        verificationStatus: "requires_user_verification",
        sourceUrl: "https://community.aws/",
      },
    ],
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
