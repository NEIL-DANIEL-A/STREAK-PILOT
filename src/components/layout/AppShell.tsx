"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/layout/Logo";
import { UndoToast } from "@/components/layout/UndoToast";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Today" },
  { href: "/badges", label: "Badges" },
  { href: "/notifications", label: "Reminders" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="w-full max-w-[73.75rem] mx-auto px-5 md:px-10 pt-4 md:pt-6 pb-28">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <Link href="/" className="py-1.5">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex gap-x-4 min-[24rem]:gap-x-5 md:gap-x-7">
          {NAV_ITEMS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={`py-3 ${
                pathname === href
                  ? "font-bold"
                  : "font-medium text-[var(--text-secondary)] hover:text-[var(--text)]"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="pt-5 md:pt-9">{children}</main>

      <UndoToast />
    </div>
  );
}
