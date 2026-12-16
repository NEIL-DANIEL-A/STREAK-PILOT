"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ListChecks, Settings, Trophy, Zap } from "lucide-react";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Today", icon: ListChecks },
  { href: "/badges", label: "Badges", icon: Trophy },
  { href: "/notifications", label: "Reminders", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
];

/** Fixed sidebar on desktop, fixed tab bar on phones. Neither ever scrolls. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isDemoMode } = useStreakPilot();

  const links = (className: string) =>
    NAV_ITEMS.map(({ href, label, icon: Icon }) => (
      <Link
        key={href}
        href={href}
        aria-current={pathname === href ? "page" : undefined}
        className={`${className} rounded-xl font-medium ${
          pathname === href
            ? "bg-[var(--accent-soft)] text-[var(--accent)] shadow-[inset_0_1px_0_var(--glass-sheen)]"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <Icon className="w-4 h-4 shrink-0" />
        {label}
      </Link>
    ));

  return (
    <div className="min-h-screen md:pl-60">
      <aside className="hidden md:flex fixed inset-y-3 left-3 w-54 flex-col overflow-hidden surface-card rounded-3xl p-3 z-20">
        <Link href="/" className="flex items-center gap-2 px-2 py-2 mb-3 font-semibold">
          <span className="btn-primary grid w-8 h-8 place-items-center rounded-xl">
            <Zap className="w-4 h-4" />
          </span>
          StreakPilot
        </Link>
        <nav aria-label="Main" className="space-y-1">
          {links("flex items-center gap-3 px-3 py-2.5 text-sm")}
        </nav>
      </aside>

      <nav
        aria-label="Main mobile"
        className="md:hidden fixed bottom-2 inset-x-2 grid grid-cols-4 surface-card tab-bar rounded-3xl p-1.5 z-20"
      >
        {links("flex flex-col items-center gap-1 py-1.5 text-[11px]")}
      </nav>

      <main className="max-w-5xl mx-auto p-4 md:p-8 pb-24 md:pb-8">
        {isDemoMode && (
          <p className="mb-4 text-xs text-[var(--warning)]">
            Demo with sample data.{" "}
            <Link href="/auth?mode=signup" className="underline">
              Create your account
            </Link>
          </p>
        )}
        {children}
      </main>
    </div>
  );
}
