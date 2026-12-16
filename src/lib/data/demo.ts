import { DateTime } from "luxon";
import { badgeRules, type ActivityRecord, type ChallengeWithRules } from "@/lib/engine";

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
 * - Pending weekly wish vote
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
      rules: badgeRules().map((r) => ({
        ...r,
        id: `demo-${r.badgeId}`,
        challengeId: "demo-chal-aws",
        startDate,
        setupAt: startDate,
        earnedAt:
          r.badgeId === "hello-world" || r.badgeId === "photo-finisher" ? startDate : null,
      })),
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
      achievementId: "demo-visit-7",
      completedAt: dt,
      source: "manual",
    });
  }

  // 5-day like streak ending yesterday
  for (let d = 1; d <= 5; d++) {
    const dt = nowUtc.minus({ days: d }).set({ hour: 14, minute: 30 }).toISO()!;
    records.push({
      id: `demo-rec-like-${d}`,
      achievementId: "demo-like-7",
      completedAt: dt,
      source: "manual",
    });
  }

  // 2 consecutive previous weeks of wish votes (this week pending!)
  for (let w = 1; w <= 2; w++) {
    const dt = nowUtc.minus({ weeks: w }).toISO()!;
    records.push({
      id: `demo-rec-poll-${w}`,
      achievementId: "demo-wish-vote-4",
      completedAt: dt,
      source: "manual",
    });
  }

  // 14 articles read
  for (let i = 1; i <= 14; i++) {
    const dt = nowUtc.minus({ days: i % 14, hours: i }).toISO()!;
    records.push({
      id: `demo-rec-read-${i}`,
      achievementId: "demo-read-10",
      completedAt: dt,
      source: "manual",
    });
  }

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
