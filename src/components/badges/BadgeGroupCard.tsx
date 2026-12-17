"use client";

import {
  BookOpen,
  CalendarCheck,
  Check,
  Heart,
  Lightbulb,
  ListChecks,
  PenLine,
  UserRound,
  Vote,
  type LucideIcon,
} from "lucide-react";
import { Ring } from "@/components/ui/Ring";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { evaluateRule, getBadge, type ChallengeRule } from "@/lib/engine";

export interface BadgeGroup {
  title: string;
  icon: LucideIcon;
  badgeIds: string[];
  /** Set for activities that add up over time, which get a number input. */
  counter?: { activity: string; unit: string };
}

export const BADGE_GROUPS: BadgeGroup[] = [
  {
    title: "Visit streak",
    icon: CalendarCheck,
    badgeIds: ["visit-7", "visit-30", "visit-45", "visit-90"],
    counter: { activity: "visit", unit: "days" },
  },
  {
    title: "Like streak",
    icon: Heart,
    badgeIds: ["like-7", "like-30", "like-45", "like-90"],
    counter: { activity: "like", unit: "days" },
  },
  {
    title: "Reading",
    icon: BookOpen,
    badgeIds: ["read-10", "read-20"],
    counter: { activity: "read_article", unit: "articles" },
  },
  {
    title: "Publishing",
    icon: PenLine,
    badgeIds: ["publish-4", "first-article"],
    counter: { activity: "publish_article", unit: "weeks" },
  },
  {
    title: "Polls",
    icon: ListChecks,
    badgeIds: ["check-single", "check-double"],
    counter: { activity: "poll_vote", unit: "weeks" },
  },
  {
    title: "Your wishes",
    icon: Lightbulb,
    badgeIds: ["idea-influencer", "first-wish"],
    counter: { activity: "wish_vote_received", unit: "votes" },
  },
  {
    title: "Profile and community",
    icon: UserRound,
    badgeIds: ["hello-world", "photo-finisher", "discussion-debut", "mobile-app"],
  },
  {
    title: "Weekly wish votes",
    icon: Vote,
    badgeIds: ["wish-vote-4"],
    counter: { activity: "wish_vote", unit: "weeks" },
  },
];

/** Shows where one activity stands. Nothing here can be edited. */
export function BadgeGroupCard({ group, rules }: { group: BadgeGroup; rules: ChallengeRule[] }) {
  const { records } = useStreakPilot();

  const members = group.badgeIds
    .map((id) => rules.find((r) => r.badgeId === id))
    .filter((r): r is ChallengeRule => Boolean(r));
  // The longest tier carries the activity's current streak or total.
  const main = group.counter
    ? members
        .filter((r) => r.requiredActivity === group.counter!.activity && r.frequency !== "once")
        .sort((a, b) => b.targetValue - a.targetValue)[0]
    : undefined;
  const ev = main ? evaluateRule(main, records) : null;
  const streak = main?.frequency === "daily" || main?.frequency === "weekly";
  const earnedCount = members.filter((r) => evaluateRule(r, records).isAchievementCompleted).length;
  const summary =
    ev && group.counter
      ? `${streak ? ev.currentStreak : ev.totalCompletions} ${group.counter.unit}`
      : `${earnedCount} of ${members.length} earned`;
  const Icon = group.icon;

  // Phones: one card per row. Laptops: cards share rows in proportion to their
  // tiles, so every row is full and the tiles line up at about the same width.
  const size = { "--n": members.length } as React.CSSProperties;
  const phoneColumns =
    members.length === 1
      ? "grid-cols-1"
      : members.length === 2 || !group.counter
        ? "grid-cols-2"
        : "grid-cols-2 sm:grid-cols-4";

  return (
    <section
      aria-label={group.title}
      style={size}
      className="surface-card rounded-3xl p-4 flex flex-col gap-3 min-w-0 lg:[flex:var(--n)_1_calc(var(--n)*7rem)]"
    >
      <div className="flex items-center gap-3">
        <span className="grid w-10 h-10 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-xs text-[var(--text-secondary)]">{group.title}</h2>
          <p className="text-lg font-bold leading-tight tabular-nums">{summary}</p>
        </div>
      </div>

      <ul
        className={`flex-1 grid gap-2 ${phoneColumns} lg:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]`}
      >
        {members.map((rule) => {
          const info = getBadge(rule.badgeId)!;
          const status = evaluateRule(rule, records);
          const earned = status.isAchievementCompleted;
          const progress = `${status.currentProgress}/${status.targetValue}`;
          return (
            <li
              key={rule.id}
              aria-label={`${info.name}: ${earned ? "earned" : "not earned"}`}
              title={info.description}
              className={`elevated-card rounded-2xl px-2 py-3 flex flex-col items-center justify-center gap-2 text-center ${
                earned ? "!border-[var(--success)]" : ""
              }`}
            >
              <Ring
                size={52}
                percent={earned ? 100 : status.progressPercentage}
                color={earned ? "var(--success)" : "var(--accent)"}
              >
                {earned ? (
                  <Check className="w-5 h-5 text-[var(--success)]" />
                ) : (
                  <span className="text-xs text-[var(--text-secondary)]">
                    {info.ruleType !== "ONE_TIME" ? progress : ""}
                  </span>
                )}
              </Ring>
              <span className="text-[11px] leading-tight font-medium">{info.name}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
