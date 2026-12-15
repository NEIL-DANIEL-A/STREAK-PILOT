"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";

export default function LandingPage() {
  const router = useRouter();
  const { user, enterDemoMode, canInstallPwa, promptPwaInstall } = useStreakPilot();

  const handleDemo = () => {
    enterDemoMode();
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-lg">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
              <Zap className="w-4 h-4" />
            </div>
            <span>StreakPilot</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[var(--text-secondary)]">
            <a href="#problem" className="hover:text-[var(--text-primary)]">
              Why StreakPilot
            </a>
            <a href="#how-it-works" className="hover:text-[var(--text-primary)]">
              How It Works
            </a>
            <a href="#features" className="hover:text-[var(--text-primary)]">
              Features
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {canInstallPwa && (
              <button
                onClick={promptPwaInstall}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </button>
            )}
            {user ? (
              <Link
                href="/dashboard"
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--accent)] text-slate-950 hover:bg-[var(--accent-hover)] transition-colors"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/auth?mode=login"
                  className="px-3.5 py-2 rounded-xl text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Log In
                </Link>
                <Link
                  href="/auth?mode=signup"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--accent)] text-slate-950 hover:bg-[var(--accent-hover)] transition-colors"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/20">
            <Sparkles className="w-3.5 h-3.5" />
            Built for Students, Developers & Learning Challenges
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1]">
            Never lose an achievement to a forgotten task.
          </h1>

          <p className="text-lg text-[var(--text-secondary)] leading-relaxed">
            Turn recurring badge requirements—daily logins, weekly polls, reading
            milestones, and certification sprints—into timezone-aware scheduled tasks
            with Web Push reminders that arrive even when your browser is closed.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/auth?mode=signup"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold bg-[var(--accent)] text-slate-950 hover:bg-[var(--accent-hover)] transition-colors"
            >
              Get Started Free
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              onClick={handleDemo}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold surface-card hover:bg-[var(--bg-elevated)] transition-colors"
            >
              Try Interactive Demo
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[var(--success)]" />
              No AWS credentials required
            </span>
            <span className="flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-[var(--accent)]" />
              VAPID Web Push & PWA
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[var(--warning)]" />
              IANA Timezone & UTC Reset
            </span>
          </div>
        </div>

        {/* Live Dashboard Preview Card */}
        <div className="lg:col-span-6">
          <div className="surface-card rounded-2xl p-6 shadow-2xl space-y-5 border border-[var(--border-strong)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
              <div>
                <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold">
                  Today&apos;s Priorities
                </p>
                <h2 className="text-lg font-semibold mt-0.5">
                  AWS Builder Center Student Rewards
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400">
                <Flame className="w-3.5 h-3.5" />
                27-day streak
              </span>
            </div>

            <div className="space-y-3">
              <div className="elevated-card rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-md border-2 border-red-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Daily Builder Center Login</p>
                    <p className="text-xs text-red-400 mt-0.5">
                      Streak at risk • Resets in 2h 15m (UTC)
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-red-500/15 text-red-400">
                  Critical
                </span>
              </div>

              <div className="elevated-card rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-md border-2 border-[var(--accent)] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Weekly Featured Poll Vote</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      2 consecutive weeks • Due Sunday 23:59 UTC
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--accent-soft)] text-[var(--accent)]">
                  High
                </span>
              </div>

              <div className="elevated-card rounded-xl p-3.5 flex items-center justify-between gap-3 opacity-75">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[var(--success)] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium line-through">
                      Read Community Article (14 / 20)
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      70% complete • 6 articles remaining
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/15 text-emerald-400">
                  70%
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section id="problem" className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-2xl sm:text-3xl font-bold">
              Why normal to-do lists fail recurring challenges
            </h2>
            <p className="text-[var(--text-secondary)]">
              Programmes like AWS Builder Center Student Rewards, 100 Days of Code, and
              certification sprints depend on strict UTC or local reset boundaries. One
              forgotten evening can erase weeks of progress.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Clock,
                title: "Timezone Reset Confusion",
                desc: "A challenge that resets at 00:00 UTC resets at 05:30 IST. StreakPilot calculates every rule in its exact IANA timezone.",
              },
              {
                icon: Flame,
                title: "Silent Streak Loss",
                desc: "Standard reminders don't know if you already completed today's check-in or if a 4-week consecutive poll streak is at risk.",
              },
              {
                icon: Bell,
                title: "Browser-Closed Delivery",
                desc: "Using VAPID Web Push and scheduled backend workers, reminders reach your desktop and phone even when the tab is closed.",
              },
            ].map((item) => (
              <div key={item.title} className="surface-card rounded-2xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)]">
                  <item.icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-base">{item.title}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works & Features */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold">How StreakPilot works</h2>
          <p className="text-[var(--text-secondary)]">
            Four steps from challenge discovery to zero missed deadlines.
          </p>
        </div>

        <div id="features" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              step: "01",
              icon: Target,
              title: "Pick or Build a Challenge",
              desc: "Start with configurable templates like AWS Builder Center Student Rewards or create custom rules.",
            },
            {
              step: "02",
              icon: Award,
              title: "7 Rule Types Supported",
              desc: "Daily streaks, weekly streaks, consecutive weeks, cumulative counts, milestones, and one-time tasks.",
            },
            {
              step: "03",
              icon: Calendar,
              title: "Deterministic Prioritization",
              desc: "See exactly what is due today, what resets tonight, and why a task is marked urgent.",
            },
            {
              step: "04",
              icon: Bell,
              title: "Installable PWA + Push",
              desc: "Install on Chrome, Edge, Android, or iOS Home Screen and sync progress across all devices.",
            },
          ].map((item) => (
            <div key={item.step} className="surface-card rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-[var(--accent)]">
                  {item.step}
                </span>
                <item.icon className="w-5 h-5 text-[var(--text-secondary)]" />
              </div>
              <h3 className="font-semibold">{item.title}</h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-[var(--accent)]" />
            <span>StreakPilot — Powered by AWS Amplify Gen 3</span>
          </div>
          <p>
            Note: Official external programme rewards must always be confirmed on their
            official portal (e.g., AWS Builder Center).
          </p>
        </div>
      </footer>
    </div>
  );
}
