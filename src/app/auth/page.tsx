"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
    case "EMAIL_NOT_VERIFIED":
      return "Confirm your email first. Open the link we sent you, then sign in.";
    case "PASSWORD_TOO_SHORT":
      return "Password must be at least 8 characters long.";
    default:
      if (message?.toLowerCase().includes("failed to fetch")) {
        return "Cannot reach the Amplify Gen 3 backend server. Ensure `aws amplifygen3 local run` is running or use Demo Mode.";
      }
      return message || "Authentication failed. Please try again.";
  }
}

function AuthForm() {
  const router = useRouter();
  const { enterDemoMode, refreshWorkspace } = useStreakPilot();
  const [mode, setMode] = useState<AuthMode>(
    useSearchParams().get("mode") === "signup" ? "signup" : "login"
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Set while we wait for the sign-up address to be confirmed.
  const [unverified, setUnverified] = useState(false);

  const backendReady = isBackendConfigured();

  const resend = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const { error } = await getBackendClient().auth.resendVerificationEmail({
      email,
      callbackURL: `${window.location.origin}/badges`,
    });
    if (error) setErrorMsg(mapAuthError(error.code, error.message));
    else setInfoMsg("Sent. Only one email a minute goes out, so check the newest one and your spam folder.");
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setUnverified(false);
    setErrorMsg(null);
    setInfoMsg(null);
  };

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
          callbackURL: `${window.location.origin}/badges`,
        });
        if (error) {
          setErrorMsg(mapAuthError(error.code, error.message));
          return;
        }
        // No session until the address is confirmed.
        setPassword("");
        setMode("login");
        setUnverified(true);
        setInfoMsg(`Check your email. Open the link we sent to ${email}, then sign in.`);
      } else if (mode === "login") {
        const { error } = await backend.auth.signIn.email({ email, password });
        if (error) {
          setUnverified(error.code === "EMAIL_NOT_VERIFIED");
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

        <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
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
                ? "Sign in to keep your streaks on every device."
                : mode === "signup"
                  ? "We will email you a link to confirm your address."
                  : "Enter your email to receive a password reset link."}
            </p>
          </div>

          {!backendReady && (
            <div className="rounded-xl p-3.5 bg-amber-500/10 border border-amber-500/30 text-xs text-[var(--warning)] space-y-1">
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
            <div className="rounded-xl p-3.5 bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-sm text-[var(--danger)]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl p-3.5 bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5 text-sm text-[var(--success)]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {unverified && (
            <button type="button" onClick={resend} className="btn-glass w-full py-2.5 rounded-xl text-sm">
              Send the verification email again
            </button>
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
                  className="field w-full !px-3.5 !py-2.5 !rounded-xl text-sm"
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
                className="field w-full !px-3.5 !py-2.5 !rounded-xl text-sm"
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
                  className="field w-full !px-3.5 !py-2.5 !rounded-xl text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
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
                  onClick={() => switchMode("signup")}
                  className="hover:text-[var(--accent)]"
                >
                  Need an account? Sign up
                </button>
                <button
                  onClick={() => switchMode("forgot")}
                  className="hover:text-[var(--accent)]"
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button
                onClick={() => switchMode("login")}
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
              className="btn-glass w-full py-2.5 rounded-xl text-xs"
            >
              Try the demo with sample data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
