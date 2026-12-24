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
      className="fixed z-30 bottom-5 left-1/2 -translate-x-1/2 w-max max-w-[92vw] rounded-full bg-[var(--text)] text-[var(--bg)] pl-6 pr-2 py-1.5 flex items-center gap-1"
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
        className="shrink-0 inline-flex items-center gap-1.5 min-h-11 px-3 font-semibold underline underline-offset-4"
      >
        <Undo2 className="size-4" />
        Undo
      </button>
      <button onClick={dismissChange} aria-label="Dismiss" className="shrink-0 grid size-11 place-items-center">
        <X className="size-5" />
      </button>
    </div>
  );
}
