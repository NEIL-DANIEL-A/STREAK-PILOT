import { NextResponse } from "next/server";

export async function GET() {
  const backendConfigured = Boolean(
    process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
  );
  const vapidConfigured = Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
  );

  // Whether reminders can be delivered at all. Values are never shown.
  const emailConfigured = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
  const workerSecretConfigured = Boolean(process.env.REMINDER_WORKER_SECRET);

  return NextResponse.json({
    ok: true,
    service: "streakpilot",
    backendConfigured,
    vapidConfigured,
    emailConfigured,
    workerSecretConfigured,
    timestamp: new Date().toISOString(),
  });
}
