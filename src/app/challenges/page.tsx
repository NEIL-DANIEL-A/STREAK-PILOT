"use client";

import { useRouter } from "next/navigation";
import { BADGE_TEMPLATE_ID } from "@/lib/engine/badges";
import React, { useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  Pause,
  Play,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";
import { CHALLENGE_TEMPLATES, type RuleType } from "@/lib/engine";

function ChallengesContent() {
  const {
    challenges,
    createChallengeFromTemplate,
    createCustomChallenge,
    updateChallengeStatus,
    deleteChallenge,
  } = useStreakPilot();
  const router = useRouter();

  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customDesc, setCustomDesc] = useState("");
  const [customTz, setCustomTz] = useState("UTC");
  const [ruleTitle, setRuleTitle] = useState("Daily Practice");
  const [ruleType, setRuleType] = useState<RuleType>("DAILY_STREAK");
  const [targetValue, setTargetValue] = useState(30);
  const [busy, setBusy] = useState(false);

  const handleUseTemplate = async (templateId: string) => {
    setBusy(true);
    const res = await createChallengeFromTemplate(templateId);
    setBusy(false);
    if (res.ok && templateId === BADGE_TEMPLATE_ID) router.push("/badges");
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await createCustomChallenge({
      name: customName.trim(),
      description: customDesc.trim(),
      category: "Custom",
      timezone: customTz,
      startDate: new Date().toISOString().slice(0, 10),
      rules: [
        {
          title: ruleTitle.trim() || "Daily Activity",
          ruleType,
          frequency:
            ruleType === "WEEKLY_STREAK" || ruleType === "CONSECUTIVE_WEEKLY"
              ? "weekly"
              : ruleType === "ONE_TIME"
                ? "once"
                : "daily",
          requiredActivity: "custom_activity",
          targetValue: Math.max(1, targetValue),
          timezone: customTz,
          reminderConfig: { enabled: true, advanceHours: 6 },
        },
      ],
    });
    setBusy(false);
    setShowCustomModal(false);
    setCustomName("");
    setCustomDesc("");
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Challenges</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Manage active programmes, pause schedules, or add new templates.
          </p>
        </div>
        <button
          onClick={() => setShowCustomModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent)] text-slate-950 hover:bg-[var(--accent-hover)]"
        >
          <Plus className="w-4 h-4" />
          Create Custom Challenge
        </button>
      </div>

      {/* Active & Paused Challenges */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Your Challenges ({challenges.length})</h2>
        {challenges.length === 0 ? (
          <div className="surface-card rounded-2xl p-6 text-sm text-[var(--text-secondary)]">
            No challenges added yet. Pick a template below or create your own.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {challenges.map((c) => (
              <div key={c.id} className="surface-card rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-base">{c.name}</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {c.rules.length} achievement{" "}
                      {c.rules.length === 1 ? "rule" : "rules"}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                      c.status === "active"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-amber-500/15 text-amber-400"
                    }`}
                  >
                    {c.status}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {c.rules.slice(0, 4).map((r) => (
                    <div
                      key={r.id}
                      className="text-xs flex items-center justify-between py-1 border-b border-[var(--border-subtle)] last:border-0"
                    >
                      <span className="truncate pr-2">{r.title}</span>
                      <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
                        {r.ruleType} ({r.timezone})
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() =>
                      updateChallengeStatus(
                        c.id,
                        c.status === "active" ? "paused" : "active"
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {c.status === "active" ? (
                      <>
                        <Pause className="w-3.5 h-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" /> Resume
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => deleteChallenge(c.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Preconfigured Templates */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Challenge Templates</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {CHALLENGE_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--accent)]">
                    {tpl.category}
                  </span>
                  {tpl.verificationStatus === "requires_user_verification" && (
                    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                      <AlertCircle className="w-3 h-3" />
                      Verify Rules
                    </span>
                  )}
                </div>
                <h3 className="font-semibold">{tpl.name}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {tpl.description}
                </p>
                <div className="text-[11px] text-[var(--text-muted)] space-y-1 pt-1">
                  <p>
                    Version: {tpl.version} • Verified: {tpl.lastVerifiedAt}
                  </p>
                  <a
                    href={tpl.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                  >
                    Official Source <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <button
                disabled={busy}
                onClick={() => handleUseTemplate(tpl.id)}
                className="w-full py-2 rounded-xl text-xs font-semibold elevated-card hover:border-[var(--accent)] transition-colors"
              >
                Add Template ({tpl.rules.length} rules)
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Custom Challenge Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCustom}
            className="w-full max-w-md surface-card rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg">Create Custom Challenge</h3>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-[var(--text-secondary)]">Challenge Name</label>
                <input
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. 30-Day LeetCode Streak"
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-[var(--text-secondary)]">Description</label>
                <input
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="Solve 1 problem daily"
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[var(--text-secondary)]">Timezone</label>
                  <select
                    value={customTz}
                    onChange={(e) => setCustomTz(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
                  >
                    <option value="UTC">UTC</option>
                    <option value="Asia/Kolkata">Asia/Kolkata</option>
                    <option value="America/New_York">America/New_York</option>
                    <option value="Europe/London">Europe/London</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-[var(--text-secondary)]">Rule Type</label>
                  <select
                    value={ruleType}
                    onChange={(e) => setRuleType(e.target.value as RuleType)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
                  >
                    <option value="DAILY_STREAK">Daily Streak</option>
                    <option value="WEEKLY_STREAK">Weekly Streak</option>
                    <option value="CONSECUTIVE_WEEKLY">Consecutive Weekly</option>
                    <option value="CUMULATIVE_COUNT">Cumulative Count</option>
                    <option value="ONE_TIME">One-Time</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[var(--text-secondary)]">Rule Title</label>
                  <input
                    required
                    value={ruleTitle}
                    onChange={(e) => setRuleTitle(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-[var(--text-secondary)]">Target</label>
                  <input
                    type="number"
                    min={1}
                    value={targetValue}
                    onChange={(e) => setTargetValue(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl font-semibold text-sm bg-[var(--accent)] text-slate-950"
            >
              Create Challenge
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function ChallengesPage() {
  return (
    <AuthGuard>
      <AppShell>
        <ChallengesContent />
      </AppShell>
    </AuthGuard>
  );
}
