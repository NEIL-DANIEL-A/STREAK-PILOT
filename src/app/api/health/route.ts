import { NextResponse } from "next/server";

export async function GET() {
  const backendConfigured = Boolean(
    process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
  );
  const vapidConfigured = Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
  );

  return NextResponse.json({
    ok: true,
    service: "streakpilot",
    backendConfigured,
    vapidConfigured,
    timestamp: new Date().toISOString(),
  });
}
