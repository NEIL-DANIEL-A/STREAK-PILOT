"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Moon, Sun, Trash2 } from "lucide-react";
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
    <div className="space-y-8">
      <PageHeader title="Settings" />

      <dl className="max-w-2xl">
        <Row label="Name">{profile?.display_name || user?.name || "StreakPilot User"}</Row>
        <Row label="Email">{user?.email}</Row>
        <Row label="Theme">
          <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="btn">
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            {theme === "dark" ? "Switch to light" : "Switch to dark"}
          </button>
        </Row>
        {canInstallPwa && (
          <Row label="App">
            <button onClick={promptPwaInstall} className="btn">
              Install app
            </button>
          </Row>
        )}
      </dl>

      <div className="flex max-w-2xl flex-wrap justify-between gap-3">
        <button
          onClick={async () => {
            await signOut();
            router.push("/");
          }}
          className="btn"
        >
          <LogOut className="size-4" />
          Log out
        </button>

        <button disabled={deleting} onClick={handleDeleteAccount} className="btn btn-danger">
          <Trash2 className="size-4" />
          {deleting ? "Deleting..." : "Delete account"}
        </button>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-18 flex-wrap items-center justify-between gap-x-6 border-b border-[var(--line)] py-3">
      <dt className="font-semibold">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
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
