"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCircle2, ClipboardList, Zap } from "lucide-react";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";

const STEPS = [
  { icon: ClipboardList, title: "Tell us where you are", text: "Once, for all 21 badges." },
  { icon: CheckCircle2, title: "Tick what you did", text: "Miss a day and that streak restarts." },
  { icon: Bell, title: "Get reminded", text: "By push, or email if you have not opened the app." },
];

export default function LandingPage() {
  const router = useRouter();
  const { user, enterDemoMode } = useStreakPilot();

  return (
    <div className="min-h-screen flex flex-col max-w-3xl mx-auto px-4">
      <header className="flex items-center justify-between py-5">
        <span className="flex items-center gap-2 font-semibold">
          <Zap className="w-5 h-5 text-[var(--accent)]" />
          StreakPilot
        </span>
        <Link
          href={user ? "/dashboard" : "/auth?mode=login"}
          className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          {user ? "Open app" : "Log in"}
        </Link>
      </header>

      <main className="flex-1 flex flex-col justify-center gap-10 py-10">
        <div className="surface-card rounded-[2rem] px-6 py-12 space-y-5 text-center">
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-balance">
            Earn all 21 Builder Center badges.
          </h1>
          <p className="text-[var(--text-secondary)]">
            A daily checklist and reminders, so a streak never ends because you forgot.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/auth?mode=signup" className="btn-primary px-6 py-3 rounded-xl">
              Start tracking
            </Link>
            <button
              onClick={() => {
                enterDemoMode();
                router.push("/dashboard");
              }}
              className="surface-card px-6 py-3 rounded-xl font-semibold hover:border-[var(--accent)]"
            >
              Try the demo
            </button>
          </div>
        </div>

        <ol className="grid sm:grid-cols-3 gap-3">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="surface-card rounded-2xl p-5 space-y-2">
              <span className="btn-primary grid w-9 h-9 place-items-center rounded-xl">
                <Icon className="w-4 h-4" />
              </span>
              <h2 className="font-semibold text-sm">{title}</h2>
              <p className="text-xs text-[var(--text-secondary)]">{text}</p>
            </li>
          ))}
        </ol>
      </main>

      <footer className="py-5 text-center text-xs text-[var(--text-muted)]">
        Unofficial tracker. Badges and rewards are confirmed on AWS Builder Center.
      </footer>
    </div>
  );
}
