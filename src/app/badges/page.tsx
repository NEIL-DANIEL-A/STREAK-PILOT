"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { BadgeTile } from "@/components/badges/BadgeTile";
import { CheckInForm } from "@/components/badges/CheckInForm";
import { nextRewardText, RewardTracker, useRewards } from "@/components/badges/RewardTracker";
import { useBadges, type BadgeStanding } from "@/components/badges/useBadges";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { BADGE_CHECKED_AT, BADGE_SOURCE_URL, needsCheckIn } from "@/lib/engine";

function BadgesContent() {
  const { loading, challenges, startTracking } = useStreakPilot();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const started = useRef(false);
  const badges = useBadges();
  const rewards = useRewards();

  const rules = challenges.flatMap((c) => c.rules).filter((r) => r.badgeId);

  // There is only one thing to track, so a new account starts on it straight away.
  useEffect(() => {
    if (loading || rules.length > 0 || started.current) return;
    started.current = true;
    startTracking().then((res) => {
      if (!res.ok) setError(res.error || "Could not start tracking");
    });
  }, [loading, rules.length, startTracking]);

  const firstTime = needsCheckIn(rules);

  if (error || rules.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title="Badges" />
        {error ? (
          <p role="alert" className="text-[var(--danger)]">
            {error}
          </p>
        ) : (
          <p className="text-[var(--text-secondary)]">Setting up your badges…</p>
        )}
      </div>
    );
  }

  if (editing || firstTime) return <CheckInForm onDone={() => setEditing(false)} />;

  const earned = badges.filter((b) => b.earned);
  const ahead = badges.filter((b) => !b.earned);

  return (
    <div className="space-y-12 md:space-y-14">
      <section>
        <PageHeader
          title={
            earned.length === 0
              ? "No badges yet"
              : `${earned.length} ${earned.length === 1 ? "badge" : "badges"} earned`
          }
          note={nextRewardText(rewards)}
        />
        {earned.length > 0 && (
          <BadgeList
            badges={earned}
            className="mt-7 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-8"
          />
        )}
      </section>

      {ahead.length > 0 && (
        <section>
          <h2 className="heading">Filling up</h2>
          <BadgeList
            badges={ahead}
            className="mt-5 grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-x-4 sm:gap-x-5 gap-y-7"
          />
        </section>
      )}

      <RewardTracker />

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button onClick={() => setEditing(true)} className="btn">
          <Pencil className="size-4" />
          Update everything at once
        </button>
        <a href={BADGE_SOURCE_URL} target="_blank" rel="noreferrer" className="note underline">
          Badge rules checked {BADGE_CHECKED_AT}. Some are unconfirmed.
        </a>
      </div>
    </div>
  );
}

/** Shows where each badge stands. Nothing here can be edited. */
function BadgeList({ badges, className }: { badges: BadgeStanding[]; className: string }) {
  return (
    <ul className={`grid ${className}`}>
      {badges.map(({ ruleId, badge, earned, progress, text }) => (
        <li
          key={ruleId}
          aria-label={`${badge.name}: ${earned ? "earned" : "not earned"}`}
          title={badge.description}
        >
          <BadgeTile badgeId={badge.id} progress={progress} />
          <span className="mt-3 block leading-tight font-semibold">{badge.name}</span>
          <span className="note mt-1 block leading-snug">{text}</span>
        </li>
      ))}
    </ul>
  );
}

export default function BadgesPage() {
  return (
    <AuthGuard>
      <AppShell>
        <BadgesContent />
      </AppShell>
    </AuthGuard>
  );
}
