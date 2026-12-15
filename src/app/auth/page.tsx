"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Zap } from "lucide-react";
import { getBackendClient, isBackendConfigured } from "@/lib/amplify/client";
import { useStreakPilot } from "@/components/providers/StreakPilotProvider";

type AuthMode = "login" | "signup" | "forgot";

function mapAuthError(code?: string, message?: string): string {
  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "Invalid email or password. Please check your credentials.";
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Try signing in instead.";
    case "PASSWORD_TOO_SHORT":
      return "Password must be at least 8 characters long.";
    default:
      if (message?.toLowerCase().includes("failed to fetch")) {
        return "Cannot reach the Amplify Gen 3 backend server. Ensure `aws amplifygen3 local run` is running or use Demo Mode.";
      }
      return message || "Authentication failed. Please try again.";
  }
}

export default function AuthPage() {
  const router = useRouter();
  const { enterDemoMode, refreshWorkspace } = useStreakPilot();
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const backendReady = isBackendConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      const backend = getBackendClient();

      if (mode === "signup") {
        const { error } = await backend.auth.signUp.email({
          email,
          password,
          name: name.trim() || email.split("@")[0],
          callbackURL: `${window.location.origin}/onboarding`,
        });
        if (error) {
          setErrorMsg(mapAuthError(error.code, error.message));
          return;
        }
        await refreshWorkspace();
        router.push("/onboarding");
      } else if (mode === "login") {
        const { error } = await backend.auth.signIn.email({ email, password });
        if (error) {
          setErrorMsg(mapAuthError(error.code, error.message));
          return;
        }
        await refreshWorkspace();
        router.push("/dashboard");
      } else {
        const { error } = await backend.auth.requestPasswordReset({
          email,
          redirectTo: `${window.location.origin}/auth`,
        });
        if (error) {
          setErrorMsg(mapAuthError(error.code, error.message));
          return;
        }
        setInfoMsg("If an account exists for that email, a password reset link has been sent.");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unexpected authentication error.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <div className="flex items-center gap-2 font-semibold">
            <Zap className="w-5 h-5 text-[var(--accent)]" />
            StreakPilot
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold">
              {mode === "login"
                ? "Welcome back"
                : mode === "signup"
                  ? "Create your account"
                  : "Reset password"}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {mode === "login"
                ? "Sign in to sync your challenges and streaks across devices."
                : mode === "signup"
                  ? "Start tracking recurring achievements with smart reminders."
                  : "Enter your email to receive a password reset link."}
            </p>
          </div>

          {!backendReady && (
            <div className="rounded-xl p-3.5 bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 space-y-1">
              <p className="font-semibold">Local Amplify Gen 3 Backend Not Connected</p>
              <p>
                Set <code>AMPLIFY_BACKEND_URL</code> and{" "}
                <code>AMPLIFY_BACKEND_PUBLISHABLE_KEY</code> (or run{" "}
                <code>aws amplifygen3 local run</code>), or explore immediately with Demo
                Mode below.
              </p>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl p-3.5 bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-sm text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl p-3.5 bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5 text-sm text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            {mode !== "forgot" && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl font-semibold text-sm bg-[var(--accent)] text-slate-950 hover:bg-[var(--accent-hover)] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === "login"
                ? "Sign In"
                : mode === "signup"
                  ? "Create Account"
                  : "Send Reset Link"}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
            {mode === "login" ? (
              <>
                <button
                  onClick={() => setMode("signup")}
                  className="hover:text-[var(--accent)]"
                >
                  Need an account? Sign up
                </button>
                <button
                  onClick={() => setMode("forgot")}
                  className="hover:text-[var(--accent)]"
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button
                onClick={() => setMode("login")}
                className="hover:text-[var(--accent)]"
              >
                Already have an account? Sign in
              </button>
            )}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                enterDemoMode();
                router.push("/dashboard");
              }}
              className="w-full py-2.5 rounded-xl text-xs font-semibold elevated-card hover:border-[var(--accent)] transition-colors"
            >
              Launch Interactive Demo (Fictional Sample Data)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
