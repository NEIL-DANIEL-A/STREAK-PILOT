"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Moon, Settings, Sun, Trash2, User } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";

function SettingsContent() {
  const router = useRouter();
  const { user, profile, theme, setTheme, signOut, canInstallPwa, promptPwaInstall } =
    useStreakPilot();
  const [deleting, setDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    if (!window.confirm("Permanently delete your account and all badge history?")) {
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
    <div className="space-y-4">
      <PageHeader icon={Settings} title="Settings" note="Your account and how the app looks." />

      <div className="surface-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)]">
            <User className="w-5 h-5" />
          </div>
          <div>
            <p className="font-semibold">
              {profile?.display_name || user?.name || "StreakPilot User"}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {user?.email}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between">
          <p className="text-sm font-medium">Theme</p>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs btn-glass"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {theme === "dark" ? "Switch to Light" : "Switch to Dark"}
          </button>
        </div>
      </div>

      {canInstallPwa && (
        <button onClick={promptPwaInstall} className="btn-primary px-4 py-2 rounded-xl text-xs">
          Install app
        </button>
      )}

      <div className="surface-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={async () => {
            await signOut();
            router.push("/");
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold btn-glass"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>

        <button
          disabled={deleting}
          onClick={handleDeleteAccount}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--danger)] text-[var(--danger)]"
        >
          <Trash2 className="w-4 h-4" />
          {deleting ? "Deleting..." : "Delete Account"}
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
