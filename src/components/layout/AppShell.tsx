"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  Calendar,
  Download,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Target,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/badges", label: "Badges", icon: Trophy },
  { href: "/challenges", label: "Challenges", icon: Target },
  { href: "/achievements", label: "Achievements", icon: Award },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/streaks", label: "Streaks", icon: Flame },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    user,
    isDemoMode,
    theme,
    setTheme,
    canInstallPwa,
    promptPwaInstall,
    resetDemoData,
    signOut,
  } = useStreakPilot();

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col surface-card border-r border-[var(--border-subtle)] shrink-0">
        <div className="p-5 flex items-center gap-2.5 border-b border-[var(--border-subtle)]">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <Link href="/" className="font-semibold text-base tracking-tight block">
              StreakPilot
            </Link>
            <span className="text-xs text-[var(--text-muted)]">Achievement Engine</span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
          {canInstallPwa && (
            <button
              onClick={promptPwaInstall}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium bg-[var(--accent)] text-slate-950 hover:bg-[var(--accent-hover)] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Install App
            </button>
          )}
          <div className="flex items-center justify-between px-2 py-1">
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {theme === "dark" ? "Light Mode" : "Dark Mode"}
            </button>
            {(user || isDemoMode) && (
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--danger)]"
              >
                <LogOut className="w-3.5 h-3.5" />
                {isDemoMode ? "Exit Demo" : "Sign Out"}
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 surface-card border-b border-[var(--border-subtle)] sticky top-0 z-30">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
          <Zap className="w-5 h-5 text-[var(--accent)]" />
          StreakPilot
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="md:hidden surface-card border-b border-[var(--border-subtle)] px-4 py-3 space-y-1 z-20">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
          {(user || isDemoMode) && (
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[var(--danger)]"
            >
              <LogOut className="w-4 h-4" />
              {isDemoMode ? "Exit Demo" : "Sign Out"}
            </button>
          )}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {isDemoMode && (
          <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-300">
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 font-semibold uppercase tracking-wider text-[10px]">
                Demo Mode
              </span>
              <span>
                Exploring fictional sample student data (isolated from real accounts).
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={resetDemoData}
                className="inline-flex items-center gap-1 text-amber-200 hover:underline font-medium"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Demo Data
              </button>
              <Link
                href="/auth"
                className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-slate-950 font-semibold"
              >
                Create Real Account
              </Link>
            </div>
          </div>
        )}

        <div className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">{children}</div>
      </main>
    </div>
  );
}
