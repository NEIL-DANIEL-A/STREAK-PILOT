"use client";

import { useEffect, useState } from "react";
import { Undo2, X } from "lucide-react";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";

export function UndoToast() {
  const { lastChange, undoLastChange, dismissChange } = useStreakPilot();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!lastChange) return;
    const timer = setTimeout(dismissChange, 10_000);
    return () => clearTimeout(timer);
  }, [lastChange, dismissChange]);

  if (!lastChange) return null;

  return (
    <div
      role="status"
      className="fixed z-30 bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 w-max max-w-[92vw] surface-card tab-bar rounded-2xl pl-4 pr-2 py-2 flex items-center gap-3 text-sm"
    >
      <span className="truncate">{error ?? lastChange.label}</span>
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const res = await undoLastChange();
          setBusy(false);
          setError(res.ok ? null : res.error || "Could not undo");
        }}
        className="btn-primary shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs"
      >
        <Undo2 className="w-3.5 h-3.5" />
        Undo
      </button>
      <button onClick={dismissChange} aria-label="Dismiss" className="shrink-0 p-1">
        <X className="w-4 h-4 text-[var(--text-muted)]" />
      </button>
    </div>
  );
}
