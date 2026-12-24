"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { getBackendClient, isBackendConfigured } from "@/lib/amplify/client";
import { Logo } from "@/components/layout/Logo";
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
        return "Cannot reach the server. Check your connection and try again.";
      }
      return message || "Authentication failed. Please try again.";
  }
}

function AuthForm() {
  const router = useRouter();
  const { refreshWorkspace } = useStreakPilot();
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
    <div className="mx-auto w-full max-w-[73.75rem] px-5 md:px-10 pb-12">
      <header className="flex items-center justify-between py-4 md:py-6">
        <Link href="/" aria-label="StreakPilot home" className="py-1.5">
          <Logo />
        </Link>
      </header>

      <main className="mx-auto mt-6 md:mt-14 w-full max-w-md">
        <h1 className="text-[2.5rem] leading-none font-semibold tracking-[-0.03em]">
          {mode === "login"
            ? "Welcome back"
            : mode === "signup"
              ? "Create your account"
              : "Reset password"}
        </h1>
        <p className="mt-3 text-[var(--text-secondary)]">
          {mode === "login"
            ? "Sign in to keep your streaks on every device."
            : mode === "signup"
              ? "We will email you a link to confirm your address."
              : "Enter your email to receive a password reset link."}
        </p>

        <div className="mt-6 space-y-4">
          {!backendReady && (
            <div className="space-y-1 text-[var(--warning)]">
              <p className="font-semibold">Local Amplify Gen 3 Backend Not Connected</p>
              <p className="break-words">
                Set <code>AMPLIFY_BACKEND_URL</code> and{" "}
                <code>AMPLIFY_BACKEND_PUBLISHABLE_KEY</code> (or run{" "}
                <code>aws amplifygen3 local run</code>).
              </p>
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="flex items-start gap-2.5 text-[var(--danger)]">
              <AlertCircle className="size-5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </p>
          )}

          {infoMsg && (
            <p role="status" className="flex items-start gap-2.5 text-[var(--success)]">
              <CheckCircle2 className="size-5 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </p>
          )}

          {unverified && (
            <button type="button" onClick={resend} className="btn w-full">
              Send the verification email again
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {mode === "signup" && (
            <label className="block space-y-1.5">
              <span className="font-semibold">Display name</span>
              <input
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="field w-full"
              />
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="font-semibold">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="field w-full"
            />
          </label>

          {mode !== "forgot" && (
            <label className="block space-y-1.5">
              <span className="font-semibold">Password</span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="field w-full"
              />
            </label>
          )}

          <button type="submit" disabled={submitting} className="btn btn-primary w-full">
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {mode === "login"
              ? "Sign in"
              : mode === "signup"
                ? "Create account"
                : "Send reset link"}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap justify-between gap-x-6">
          {mode === "login" ? (
            <>
              <button onClick={() => switchMode("signup")} className="link min-h-11">
                Need an account? Sign up
              </button>
              <button onClick={() => switchMode("forgot")} className="link min-h-11">
                Forgot password?
              </button>
            </>
          ) : (
            <button onClick={() => switchMode("login")} className="link min-h-11">
              Already have an account? Sign in
            </button>
          )}
        </div>
      </main>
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
