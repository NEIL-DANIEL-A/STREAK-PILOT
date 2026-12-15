import { DateTime } from "luxon";
import type { ActivityRecord, ChallengeWithRules } from "@/lib/engine";

export interface DemoDataset {
  displayName: string;
  timezone: string;
  challenges: ChallengeWithRules[];
  records: ActivityRecord[];
  reminderPreferences: {
    enabled: boolean;
    timezone: string;
    dailyMorningHour: number;
    dailyEveningHour: number;
    quietHoursEnabled: boolean;
    quietStartHour: number;
    quietEndHour: number;
    advanceHours: number;
  };
}

/**
 * Generates a realistic fictional demonstration dataset:
 * - Student with multiple active achievements
 * - 27-day login streak (today's login still pending!)
 * - Incomplete daily like action
 * - Pending weekly featured poll
 * - Cumulative reading objective (14 / 20 articles)
 */
export function createDemoDataset(now: Date = new Date()): DemoDataset {
  const nowUtc = DateTime.fromJSDate(now, { zone: "utc" });
  const startDate = nowUtc.minus({ days: 30 }).toFormat("yyyy-MM-dd");

  const challenges: ChallengeWithRules[] = [
    {
      id: "demo-chal-aws",
      name: "AWS Builder Center Student Rewards",
      status: "active",
      rules: [
        {
          id: "demo-rule-login",
          challengeId: "demo-chal-aws",
          title: "Daily Builder Center Login",
          description: "Sign in to AWS Builder Center once per UTC day.",
          ruleType: "DAILY_STREAK",
          frequency: "daily",
          requiredActivity: "daily_login",
          targetValue: 30,
          startDate,
          timezone: "UTC",
          dailyResetHour: 0,
          reminderConfig: { enabled: true, advanceHours: 8 },
          verificationStatus: "requires_user_verification",
          sourceUrl: "https://community.aws/",
        },
        {
          id: "demo-rule-like",
          challengeId: "demo-chal-aws",
          title: "Daily Article Like",
          description: "Like at least one community article today.",
          ruleType: "DAILY_STREAK",
          frequency: "daily",
          requiredActivity: "daily_like",
          targetValue: 14,
          startDate,
          timezone: "UTC",
          dailyResetHour: 0,
          reminderConfig: { enabled: true, advanceHours: 8 },
          verificationStatus: "requires_user_verification",
          sourceUrl: "https://community.aws/",
        },
        {
          id: "demo-rule-poll",
          challengeId: "demo-chal-aws",
          title: "Weekly Featured Poll Vote",
          description: "Vote in this week's featured poll before the weekly UTC reset.",
          ruleType: "CONSECUTIVE_WEEKLY",
          frequency: "weekly",
          requiredActivity: "weekly_poll",
          targetValue: 4,
          requiredConsecutivePeriods: 4,
          startDate,
          timezone: "UTC",
          weekStartDay: 1,
          reminderConfig: { enabled: true, advanceHours: 48 },
          verificationStatus: "requires_user_verification",
          sourceUrl: "https://community.aws/",
        },
        {
          id: "demo-rule-read",
          challengeId: "demo-chal-aws",
          title: "Read 20 Community Articles",
          description: "Cumulative reading milestone for AWS Builder Center articles.",
          ruleType: "CUMULATIVE_COUNT",
          frequency: "flexible",
          requiredActivity: "read_article",
          targetValue: 20,
          startDate,
          timezone: "UTC",
          reminderConfig: { enabled: true, advanceHours: 12 },
          verificationStatus: "requires_user_verification",
          sourceUrl: "https://community.aws/",
        },
        {
          id: "demo-rule-profile",
          challengeId: "demo-chal-aws",
          title: "Complete Builder Profile",
          description: "One-time profile setup with bio and avatar.",
          ruleType: "ONE_TIME",
          frequency: "once",
          requiredActivity: "profile_setup",
          targetValue: 1,
          startDate,
          timezone: "UTC",
          verificationStatus: "requires_user_verification",
          sourceUrl: "https://community.aws/",
        },
      ],
    },
    {
      id: "demo-chal-cert",
      name: "AWS Solutions Architect 30-Day Sprint",
      status: "active",
      rules: [
        {
          id: "demo-rule-study",
          challengeId: "demo-chal-cert",
          title: "Daily Study Module",
          description: "Complete 1 architecture domain module.",
          ruleType: "DAILY_STREAK",
          frequency: "daily",
          requiredActivity: "study_module",
          targetValue: 30,
          startDate,
          timezone: "Asia/Kolkata",
          dailyResetHour: 0,
          reminderConfig: { enabled: true, advanceHours: 6 },
        },
      ],
    },
  ];

  const records: ActivityRecord[] = [];

  // 27-day consecutive login streak ending yesterday (so today is due and streakAtRisk!)
  for (let d = 1; d <= 27; d++) {
    const dt = nowUtc.minus({ days: d }).set({ hour: 10, minute: 15 }).toISO()!;
    records.push({
      id: `demo-rec-login-${d}`,
      achievementId: "demo-rule-login",
      completedAt: dt,
      source: "manual",
    });
  }

  // 5-day like streak ending yesterday
  for (let d = 1; d <= 5; d++) {
    const dt = nowUtc.minus({ days: d }).set({ hour: 14, minute: 30 }).toISO()!;
    records.push({
      id: `demo-rec-like-${d}`,
      achievementId: "demo-rule-like",
      completedAt: dt,
      source: "manual",
    });
  }

  // 2 consecutive previous weeks of poll votes (this week pending!)
  for (let w = 1; w <= 2; w++) {
    const dt = nowUtc.minus({ weeks: w }).toISO()!;
    records.push({
      id: `demo-rec-poll-${w}`,
      achievementId: "demo-rule-poll",
      completedAt: dt,
      source: "manual",
    });
  }

  // 14 articles read
  for (let i = 1; i <= 14; i++) {
    const dt = nowUtc.minus({ days: i % 14, hours: i }).toISO()!;
    records.push({
      id: `demo-rec-read-${i}`,
      achievementId: "demo-rule-read",
      completedAt: dt,
      source: "manual",
    });
  }

  // Profile completed
  records.push({
    id: "demo-rec-profile-1",
    achievementId: "demo-rule-profile",
    completedAt: nowUtc.minus({ days: 27 }).toISO()!,
    source: "manual",
  });

  // Today's study module completed
  records.push({
    id: "demo-rec-study-0",
    achievementId: "demo-rule-study",
    completedAt: nowUtc.minus({ hours: 2 }).toISO()!,
    source: "manual",
  });

  return {
    displayName: "Alex Rivera (Demo Student)",
    timezone: "UTC",
    challenges,
    records,
    reminderPreferences: {
      enabled: true,
      timezone: "UTC",
      dailyMorningHour: 9,
      dailyEveningHour: 19,
      quietHoursEnabled: true,
      quietStartHour: 22,
      quietEndHour: 7,
      advanceHours: 6,
    },
  };
}
