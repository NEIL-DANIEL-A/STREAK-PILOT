export type RuleType =
  | "DAILY_STREAK"
  | "WEEKLY_STREAK"
  | "CONSECUTIVE_WEEKLY"
  | "CUMULATIVE_COUNT"
  | "ONE_TIME"
  | "MILESTONE"
  | "FLEXIBLE_RECURRING";

export type Frequency = "daily" | "weekly" | "once" | "flexible";

/** ISO weekday: 1 = Monday, ..., 7 = Sunday */
export type WeekStartDay = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type VerificationStatus = "verified" | "requires_user_verification";

export interface ReminderConfig {
  enabled: boolean;
  advanceHours?: number;
  dailyHour?: number;
  weeklyReminderDays?: WeekStartDay[];
}

export interface ChallengeRule {
  id: string;
  challengeId: string;
  title: string;
  description?: string;
  ruleType: RuleType;
  frequency: Frequency;
  requiredActivity: string;
  targetValue: number;
  startDate: string; // YYYY-MM-DD or ISO string
  endDate?: string | null;
  timezone: string; // IANA timezone identifier, e.g. 'UTC', 'Asia/Kolkata'
  dailyResetHour?: number; // 0-23 in `timezone`, default 0
  weekStartDay?: WeekStartDay; // 1=Monday .. 7=Sunday, default 1
  requiredConsecutivePeriods?: number;
  gracePeriodHours?: number;
  reminderConfig?: ReminderConfig;
  verificationStatus?: VerificationStatus;
  sourceUrl?: string;
  lastVerifiedAt?: string;
  /** Set for AWS Builder Center badges; see badges.ts. */
  badgeId?: string;
  /** The user says Builder Center already awarded this badge. */
  earnedAt?: string | null;
  /** When the user last answered the badge check-in; unset means still to be asked. */
  setupAt?: string | null;
  /** Progress the user had before tracking: a streak length or count as of a date. */
  baseline?: { count: number; asOf: string } | null;
}

export interface ActivityRecord {
  id: string;
  achievementId: string;
  completedAt: string; // UTC ISO timestamp
  activityDate?: string; // Optional YYYY-MM-DD
  source: "manual" | "external_verified";
  notes?: string;
  idempotencyKey?: string;
}

export interface PeriodWindow {
  startUtc: string;
  endUtc: string;
  key: string; // e.g., '2026-12-15' for daily or '2026-W51' for weekly
}

export interface RuleEvaluation {
  isDue: boolean;
  isCompletedForCurrentPeriod: boolean;
  isAchievementCompleted: boolean;
  isDeadlinePassed: boolean;
  currentStreak: number;
  longestStreak: number;
  completedPeriodsCount: number;
  totalCompletions: number;
  currentProgress: number;
  targetValue: number;
  progressPercentage: number;
  nextDueAt: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  nextMilestone: number | null;
  shouldSendReminder: boolean;
  streakAtRisk: boolean;
  missedDates: string[];
  completedDates: string[];
}

export type TaskPriority = "critical" | "high" | "medium" | "low";

export interface PrioritizedTask {
  achievementId: string;
  challengeId: string;
  challengeName: string;
  title: string;
  description?: string;
  ruleType: RuleType;
  priority: TaskPriority;
  priorityScore: number;
  reason: string;
  dueAt: string | null;
  hoursRemaining: number | null;
  streakAtRisk: boolean;
  isCompleted: boolean;
  currentStreak: number;
  progressPercentage: number;
  timezone: string;
}
export interface ChallengeWithRules {
  id: string;
  name: string;
  status: "active" | "paused" | "completed" | "archived";
  rules: ChallengeRule[];
}
