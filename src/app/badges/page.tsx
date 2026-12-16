"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Pencil, Trophy } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { BADGE_GROUPS, BadgeGroupCard } from "@/components/badges/BadgeGroupCard";
import { CheckInForm } from "@/components/badges/CheckInForm";
import { RewardTracker } from "@/components/badges/RewardTracker";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { BADGE_CHECKED_AT, BADGE_SOURCE_URL, needsCheckIn } from "@/lib/engine";

function BadgesContent() {
  const { loading, challenges, startTracking } = useStreakPilot();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const started = useRef(false);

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

  return (
    <div className="space-y-4">
      <PageHeader icon={Trophy} title="Badges" note="View only. Tick daily tasks on Today.">
        {!firstTime && !editing && rules.length > 0 && (
          <button
            onClick={() => setEditing(true)}
            className="btn-glass inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs"
          >
            <Pencil className="w-3.5 h-3.5" />
            Update everything at once
          </button>
        )}
      </PageHeader>

      {error && (
        <p role="alert" className="text-xs text-[var(--danger)]">
          {error}
        </p>
      )}

      {rules.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">Setting up your badges…</p>
      ) : editing || firstTime ? (
        <CheckInForm onDone={() => setEditing(false)} />
      ) : (
        <>
          <RewardTracker />
          <div className="flex flex-col lg:flex-row lg:flex-wrap gap-3">
            {BADGE_GROUPS.map((group) => (
              <BadgeGroupCard key={group.title} group={group} rules={rules} />
            ))}
          </div>
          <a
            href={BADGE_SOURCE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:underline"
          >
            Badge rules checked {BADGE_CHECKED_AT}; some are unconfirmed
            <ExternalLink className="w-3 h-3" />
          </a>
        </>
      )}
    </div>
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
