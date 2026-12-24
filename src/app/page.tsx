"use client";

import Link from "next/link";
import { BadgeTile } from "@/components/badges/BadgeTile";
import { Logo } from "@/components/layout/Logo";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { BADGES } from "@/lib/engine";

const STEPS = [
  { title: "Say where you are", text: "Once, for all 21 badges." },
  { title: "Tick what you did", text: "Miss a day and that streak restarts." },
  { title: "Get reminded", text: "By push notification, at the times you choose." },
];

export default function LandingPage() {
  const { user } = useStreakPilot();

  return (
    <div className="flex min-h-screen w-full max-w-[73.75rem] flex-col mx-auto px-5 md:px-10">
      <header className="flex items-center justify-between py-4 md:py-6">
        <Logo />
        <Link href={user ? "/dashboard" : "/auth?mode=login"} className="py-3 font-semibold">
          {user ? "Open app" : "Log in"}
        </Link>
      </header>

      <main className="flex-1 py-6 md:py-10">
        <h1 className="title max-w-3xl">Earn all 21 Builder Center badges.</h1>
        <p className="mt-5 max-w-xl text-balance text-lg text-[var(--text-secondary)]">
          A daily checklist and reminders, so a streak never ends because you forgot.
        </p>
        <Link href="/auth?mode=signup" className="btn btn-primary mt-7 text-lg px-7 py-3">
          Start tracking
        </Link>

        <div aria-hidden="true" className="mt-10 md:mt-14 grid grid-cols-7 gap-1.5 sm:gap-3 md:gap-4">
          {BADGES.map((badge) => (
            <BadgeTile key={badge.id} badgeId={badge.id} />
          ))}
        </div>

        <ul className="mt-12 md:mt-16 grid sm:grid-cols-3 gap-x-8 gap-y-6">
          {STEPS.map(({ title, text }) => (
            <li key={title}>
              <h2 className="text-xl font-semibold">{title}</h2>
              <p className="mt-1 text-[var(--text-secondary)]">{text}</p>
            </li>
          ))}
        </ul>
      </main>

      <footer className="note py-8">
        Unofficial tracker. AWS Builder Center confirms badges and rewards.
      </footer>
    </div>
  );
}
