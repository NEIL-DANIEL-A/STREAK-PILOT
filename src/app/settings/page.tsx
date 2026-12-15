"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Moon, Sun, Trash2, User } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";

function SettingsContent() {
  const router = useRouter();
  const { user, profile, isDemoMode, theme, setTheme, signOut } = useStreakPilot();
  const [deleting, setDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    if (isDemoMode) {
      await signOut();
      router.push("/");
      return;
    }
    if (!window.confirm("Permanently delete your account and all challenge history?")) {
      return;
    }
    setDeleting(true);
    const res = await fetch("/api/account/delete", { method: "DELETE" });
    setDeleting(false);
    if (res.ok) {
      await signOut();
      router.push("/");
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Profile & Settings</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Manage your account identity, appearance, and connected session.
        </p>
      </div>

      <div className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)]">
            <User className="w-5 h-5" />
          </div>
          <div>
            <p className="font-semibold">
              {isDemoMode
                ? "Alex Rivera (Demo)"
                : profile?.display_name || user?.name || "StreakPilot User"}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {isDemoMode ? "demo@streakpilot.local" : user?.email || "Authenticated"}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Appearance Theme</p>
            <p className="text-xs text-[var(--text-muted)]">
              Switch between dark navy and light mode.
            </p>
          </div>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold elevated-card"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {theme === "dark" ? "Switch to Light" : "Switch to Dark"}
          </button>
        </div>
      </div>

      <div className="surface-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={async () => {
            await signOut();
            router.push("/");
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold elevated-card hover:border-[var(--accent)]"
        >
          <LogOut className="w-4 h-4" />
          {isDemoMode ? "Exit Demo Mode" : "Log Out"}
        </button>

        <button
          disabled={deleting}
          onClick={handleDeleteAccount}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-red-500/15 text-red-400 hover:bg-red-500/25"
        >
          <Trash2 className="w-4 h-4" />
          {isDemoMode ? "Reset & Exit" : deleting ? "Deleting..." : "Delete Account"}
        </button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AuthGuard>
      <AppShell>
        <SettingsContent />
      </AppShell>
    </AuthGuard>
  );
}
