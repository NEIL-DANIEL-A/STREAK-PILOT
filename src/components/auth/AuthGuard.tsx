"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { loading, user, isDemoMode } = useStreakPilot();

  useEffect(() => {
    if (!loading && !user && !isDemoMode) {
      router.replace("/auth");
    }
  }, [loading, user, isDemoMode, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
        <Loader2 className="w-5 h-5 animate-spin text-[var(--accent)]" />
        Loading your workspace...
      </div>
    );
  }

  if (!user && !isDemoMode) {
    return null;
  }

  return <>{children}</>;
}
