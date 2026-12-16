import { DateTime } from "luxon";
import { evaluateRule } from "./evaluator";
import { getDailyPeriodWindow, getWeeklyPeriodWindow } from "./timezone";
import type { ActivityRecord, ChallengeRule, Frequency, RuleType } from "./types";

/**
 * AWS Builder Center badge catalog (21 badges), checked 2026-12-16.
 *
 * Sources: the official FAQ, the signed-in Badges tab (icons only), and community
 * guides written before the badge change. `confidence` records which one backs
 * each entry, so guesses are never shown as official.
 */
export const BADGE_SOURCE_URL = "https://builder.aws.com/faq#badges";
export const BADGE_CHECKED_AT = "2026-12-16";
export const BADGE_TEMPLATE_ID = "tpl-aws-builder-student-rewards";

export const REWARD_TIERS = [
  { badges: 7, reward: "$10 AWS credits" },
  { badges: 14, reward: "$20 more AWS credits" },
  { badges: 21, reward: "$100 certification voucher" },
] as const;

export type BadgeConfidence = "official" | "community" | "inferred" | "unknown";

export const CONFIDENCE_LABEL: Record<BadgeConfidence, string> = {
  official: "Confirmed by AWS",
  community: "From community guides",
  inferred: "Read from badge icon",
  unknown: "Requirement unknown",
};

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  /** The check-in wording. Badges sharing an activity share check-ins. */
  action: string;
  activity: string;
  ruleType: RuleType;
  frequency: Frequency;
  target: number;
  confidence: BadgeConfidence;
}

function badge(
  id: string,
  name: string,
  description: string,
  action: string,
  activity: string,
  ruleType: RuleType,
  target: number,
  confidence: BadgeConfidence
): BadgeDefinition {
  const frequency: Frequency =
    ruleType === "DAILY_STREAK"
      ? "daily"
      : ruleType === "CONSECUTIVE_WEEKLY"
        ? "weekly"
        : ruleType === "ONE_TIME"
          ? "once"
          : "flexible";
  return { id, name, description, action, activity, ruleType, frequency, target, confidence };
}

const visit = (days: number, confidence: BadgeConfidence) =>
  badge(`visit-${days}`, `${days}-Day Visit Streak`, `Visit Builder Center signed in, ${days} days in a row.`, "Visit Builder Center", "visit", "DAILY_STREAK", days, confidence);

const like = (days: number, confidence: BadgeConfidence) =>
  badge(`like-${days}`, `${days}-Day Like Streak`, `Like content ${days} days in a row.`, "Like one piece of content", "like", "DAILY_STREAK", days, confidence);

const read = (count: number, confidence: BadgeConfidence) =>
  badge(`read-${count}`, `Read ${count} Articles`, `Read ${count} different articles on Builder Center.`, "Read an article", "read_article", "CUMULATIVE_COUNT", count, confidence);

export const BADGES: BadgeDefinition[] = [
  badge("hello-world", "Hello, World!", "Complete the About section of your profile.", "Fill in your About section", "profile_about", "ONE_TIME", 1, "official"),
  badge("photo-finisher", "Photo Finisher", "Upload a profile photo.", "Upload a profile photo", "profile_photo", "ONE_TIME", 1, "official"),
  read(10, "community"),
  read(20, "official"),
  visit(7, "community"),
  visit(30, "community"),
  visit(45, "official"),
  visit(90, "community"),
  badge("discussion-debut", "Discussion Debut", "Post your first comment.", "Post a comment", "comment", "ONE_TIME", 1, "community"),
  badge("first-wish", "First Wish", "Publish your first wish on the AWS Wishlist.", "Publish a wish", "publish_wish", "ONE_TIME", 1, "community"),
  badge("first-article", "First Article", "Publish your first article.", "Publish an article", "publish_article", "ONE_TIME", 1, "community"),
  badge("idea-influencer", "Idea Influencer", "Get 10 votes on your wishes.", "Log a vote on your wish", "wish_vote_received", "CUMULATIVE_COUNT", 10, "community"),
  badge("wish-vote-4", "4-Week Wish Vote Streak", "Vote on a wish every week for 4 weeks in a row.", "Vote on a wish this week", "wish_vote", "CONSECUTIVE_WEEKLY", 4, "community"),
  badge("publish-4", "4-Week Publishing Streak", "Publish at least one article every week for 4 weeks in a row.", "Publish an article", "publish_article", "CONSECUTIVE_WEEKLY", 4, "community"),
  like(7, "community"),
  like(30, "community"),
  like(45, "inferred"),
  like(90, "community"),
  badge("mobile-app", "Mobile App", "Get the Builder Center mobile app and sign in.", "Sign in on the mobile app", "mobile_app", "ONE_TIME", 1, "inferred"),
  // These two keep their first ids, which saved trackers refer to.
  badge("check-single", "Poll Participant", "Vote in a featured poll on Builder Center.", "Vote in a featured poll", "poll_vote", "ONE_TIME", 1, "official"),
  badge("check-double", "Poll Regular", "Vote in a featured poll at least once a week for 4 weeks in a row.", "Vote in a featured poll", "poll_vote", "CONSECUTIVE_WEEKLY", 4, "official"),
];

const BADGE_BY_ID = new Map(BADGES.map((b) => [b.id, b]));

export function getBadge(id: string | undefined): BadgeDefinition | undefined {
  return id ? BADGE_BY_ID.get(id) : undefined;
}

/** Rule definitions for the Builder Center template. Streaks always run on UTC. */
export function badgeRules(): Omit<ChallengeRule, "id" | "challengeId" | "startDate">[] {
  return BADGES.map((b) => ({
    badgeId: b.id,
    title: b.name,
    description: b.description,
    ruleType: b.ruleType,
    frequency: b.frequency,
    requiredActivity: b.activity,
    targetValue: b.target,
    requiredConsecutivePeriods: b.ruleType === "CONSECUTIVE_WEEKLY" ? b.target : undefined,
    timezone: "UTC",
    dailyResetHour: 0,
    weekStartDay: 1,
    reminderConfig: {
      enabled: b.frequency === "daily" || b.frequency === "weekly",
      advanceHours: b.frequency === "weekly" ? 24 : 8,
    },
    verificationStatus: b.confidence === "official" ? "verified" : "requires_user_verification",
    sourceUrl: BADGE_SOURCE_URL,
  }));
}

/**
 * Turns stored records into the records each badge rule should be judged on:
 * check-ins are shared by badges with the same activity, and progress the user
 * already had before joining is filled in from `rule.baseline`.
 * Run once, on raw records.
 */
export function expandBadgeRecords(
  rules: ChallengeRule[],
  records: ActivityRecord[]
): ActivityRecord[] {
  const groups = new Map<string, ChallengeRule[]>();
  const groupOfRule = new Map<string, string>();
  for (const rule of rules) {
    if (!rule.badgeId) continue;
    const key = `${rule.challengeId}|${rule.requiredActivity}`;
    groups.set(key, [...(groups.get(key) ?? []), rule]);
    groupOfRule.set(rule.id, key);
  }
  if (groups.size === 0) return records;

  const result: ActivityRecord[] = [];
  for (const record of records) {
    const key = groupOfRule.get(record.achievementId);
    if (!key) {
      result.push(record);
      continue;
    }
    for (const rule of groups.get(key)!) {
      result.push({ ...record, achievementId: rule.id });
    }
  }

  for (const rule of rules) {
    if (!rule.badgeId || !rule.baseline) continue;
    const { count, asOf } = rule.baseline;
    const anchor = DateTime.fromISO(asOf, { zone: "utc" }).set({ hour: 12 });
    const unit =
      rule.frequency === "daily" ? "days" : rule.frequency === "weekly" ? "weeks" : null;
    for (let i = 0; i < Math.min(count, 400); i++) {
      const at = unit ? anchor.minus({ [unit]: i }) : anchor;
      result.push({
        id: `baseline:${rule.id}:${i}`,
        achievementId: rule.id,
        completedAt: at.toISO()!,
        source: "manual",
      });
    }
  }
  return result;
}

/**
 * The rules worth acting on now. For badges, only the next unearned tier of each
 * streak or count is kept (not all of 7/30/45/90), and one-off badges stay on the
 * Badges page instead of the daily list. Other rules pass through.
 */
export function activeTierRules(
  rules: ChallengeRule[],
  records: ActivityRecord[],
  now: Date = new Date()
): ChallengeRule[] {
  const next = new Map<string, ChallengeRule>();
  const others: ChallengeRule[] = [];

  for (const rule of rules) {
    if (!rule.badgeId) {
      others.push(rule);
      continue;
    }
    if (rule.frequency === "once" || rule.requiredActivity === "wish_vote_received") continue;
    if (evaluateRule(rule, records, now).isAchievementCompleted) continue;
    const key = `${rule.challengeId}|${rule.requiredActivity}|${rule.frequency}`;
    const current = next.get(key);
    if (!current || rule.targetValue < current.targetValue) next.set(key, rule);
  }

  return [...next.values(), ...others];
}

export interface RewardTierStatus {
  badges: number;
  reward: string;
  reached: boolean;
  /** Earliest UTC date (yyyy-MM-dd) if nothing is missed; null if it cannot be estimated. */
  earliestDate: string | null;
}

export function rewardSummary(
  rules: ChallengeRule[],
  records: ActivityRecord[],
  now: Date = new Date()
): { earned: number; total: number; tiers: RewardTierStatus[] } {
  const today = DateTime.fromJSDate(now, { zone: "utc" }).startOf("day");
  const badgeOnly = rules.filter((r) => r.badgeId);
  let earned = 0;
  const daysToGo: number[] = [];

  for (const rule of badgeOnly) {
    const ev = evaluateRule(rule, records, now);
    if (ev.isAchievementCompleted) {
      earned += 1;
      continue;
    }
    // Badges with unknown rules, or that depend on other people, have no estimate.
    if (getBadge(rule.badgeId)?.confidence === "unknown") continue;
    if (rule.requiredActivity === "wish_vote_received") continue;

    const remaining = Math.max(0, rule.targetValue - ev.currentStreak);
    const periodsAhead = ev.isCompletedForCurrentPeriod ? remaining : Math.max(0, remaining - 1);
    if (rule.frequency === "daily") daysToGo.push(periodsAhead);
    else if (rule.frequency === "weekly") daysToGo.push(periodsAhead * 7);
    else daysToGo.push(0);
  }
  daysToGo.sort((a, b) => a - b);

  const tiers = REWARD_TIERS.map(({ badges, reward }) => {
    const needed = badges - earned;
    const reached = needed <= 0;
    const days = reached ? undefined : daysToGo[needed - 1];
    return {
      badges,
      reward,
      reached,
      earliestDate: days === undefined ? null : today.plus({ days }).toFormat("yyyy-MM-dd"),
    };
  });

  return { earned, total: badgeOnly.length, tiers };
}

/** True until the user has answered the first-time check-in for every badge. */
export function needsCheckIn(rules: ChallengeRule[]): boolean {
  return rules.some((r) => r.badgeId && !r.setupAt);
}

export interface CheckInAnswers {
  /** Where the user is now, keyed by activity: streak length or running total. */
  counts: Record<string, number>;
  /** Streak activities already done today (daily) or this week (weekly). */
  doneNow: Record<string, boolean>;
  /** Badge ids the user already holds. */
  earned: Set<string>;
}

/**
 * What to store when the user states a streak length or running total.
 * `doneNow` means the streak already includes today (or this week).
 */
export function progressPatch(
  rule: ChallengeRule,
  value: number,
  doneNow: boolean,
  records: ActivityRecord[],
  now: Date = new Date()
): Pick<ChallengeRule, "earnedAt" | "baseline"> {
  const entered = Math.max(0, Math.floor(value || 0));
  let count = 0;
  let asOf = DateTime.fromJSDate(now, { zone: "utc" });

  if (rule.frequency === "daily" || rule.frequency === "weekly") {
    count = entered;
    // A streak that stops at the previous period leaves the current one to do.
    if (!doneNow) asOf = asOf.minus(rule.frequency === "daily" ? { days: 1 } : { weeks: 1 });
  } else if (rule.frequency !== "once") {
    // Totals include check-ins already stored here, so only add the difference.
    const stored = records.filter(
      (r) => r.achievementId === rule.id && !r.id.startsWith("baseline:")
    ).length;
    count = Math.max(0, entered - stored);
  }

  const reached = rule.frequency !== "once" && entered >= rule.targetValue;
  return {
    earnedAt: reached ? (rule.earnedAt ?? now.toISOString()) : (rule.earnedAt ?? null),
    baseline: count > 0 ? { count, asOf: asOf.toFormat("yyyy-MM-dd") } : null,
  };
}

/** Turns check-in answers into what to store on one badge rule. */
export function checkInPatch(
  rule: ChallengeRule,
  answers: CheckInAnswers,
  records: ActivityRecord[],
  now: Date = new Date()
): Pick<ChallengeRule, "earnedAt" | "baseline" | "setupAt"> {
  const stamp = now.toISOString();
  const value = answers.counts[rule.requiredActivity] ?? 0;
  const { earnedAt, baseline } = progressPatch(
    { ...rule, earnedAt: null },
    value,
    Boolean(answers.doneNow[rule.requiredActivity]),
    records,
    now
  );
  const ticked =
    answers.earned.has(rule.badgeId ?? "") ||
    // Anyone with a publishing streak has published a first article, and a poll
    // streak means they have voted in a poll.
    (rule.badgeId === "first-article" && (answers.counts.publish_article ?? 0) > 0) ||
    (rule.badgeId === "check-single" && (answers.counts.poll_vote ?? 0) > 0);

  return {
    setupAt: stamp,
    earnedAt: ticked || earnedAt ? (rule.earnedAt ?? stamp) : null,
    baseline,
  };
}

export interface BrokenStreak {
  rule: ChallengeRule;
  /** How long the streak was before the missed day or week. */
  lost: number;
}

/** Streaks still being chased that restarted because a period went unconfirmed. */
export function brokenStreaks(
  rules: ChallengeRule[],
  records: ActivityRecord[],
  now: Date = new Date()
): BrokenStreak[] {
  const broken: BrokenStreak[] = [];
  for (const rule of activeTierRules(rules, records, now)) {
    if (!rule.badgeId || (rule.frequency !== "daily" && rule.frequency !== "weekly")) continue;
    if (evaluateRule(rule, records, now).currentStreak > 0) continue;
    const times = records
      .filter((r) => r.achievementId === rule.id)
      .map((r) => new Date(r.completedAt).getTime());
    if (times.length === 0) continue;
    const lost = evaluateRule(rule, records, new Date(Math.max(...times))).currentStreak;
    if (lost > 0) broken.push({ rule, lost });
  }
  return broken;
}

/**
 * How to take back a rule's latest check-in: today's or this week's for a streak,
 * the newest one for a count. Badges with the same activity share check-ins, so
 * all of them are cleared. `records` are the stored rows, not the expanded ones.
 */
export function untickPlan(
  rules: ChallengeRule[],
  records: ActivityRecord[],
  ruleId: string,
  now: Date = new Date()
): { recordIds: string[]; rules: ChallengeRule[] } {
  const rule = rules.find((r) => r.id === ruleId);
  if (!rule) return { recordIds: [], rules: [] };
  const group = rules.filter(
    (r) => r.challengeId === rule.challengeId && r.requiredActivity === rule.requiredActivity
  );
  const ids = new Set(group.map((r) => r.id));
  const own = records.filter((r) => ids.has(r.achievementId));

  if (rule.frequency === "daily" || rule.frequency === "weekly") {
    const unit = rule.frequency === "daily" ? { days: 1 } : { weeks: 1 };
    const period =
      rule.frequency === "daily"
        ? getDailyPeriodWindow(now, rule.timezone, rule.dailyResetHour)
        : getWeeklyPeriodWindow(now, rule.timezone, rule.weekStartDay, rule.dailyResetHour);
    const inPeriod = (at: Date) =>
      at >= new Date(period.startUtc) && at <= new Date(period.endUtc);
    return {
      recordIds: own.filter((r) => inPeriod(new Date(r.completedAt))).map((r) => r.id),
      // A check-in answer of "includes today" has no row, so shorten it instead.
      rules: group.flatMap((r) => {
        if (!r.baseline) return [];
        const anchor = DateTime.fromISO(r.baseline.asOf, { zone: "utc" }).set({ hour: 12 });
        if (!inPeriod(anchor.toJSDate())) return [];
        const count = r.baseline.count - 1;
        const asOf = anchor.minus(unit).toFormat("yyyy-MM-dd");
        return [{ ...r, baseline: count > 0 ? { count, asOf } : null }];
      }),
    };
  }

  const newest = [...own].sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0];
  if (newest) return { recordIds: [newest.id], rules: [] };
  return {
    recordIds: [],
    rules: group.flatMap((r) => {
      if (!r.baseline) return [];
      const count = r.baseline.count - 1;
      return [{ ...r, baseline: count > 0 ? { ...r.baseline, count } : null }];
    }),
  };
}
