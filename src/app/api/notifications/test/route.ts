import { NextResponse } from "next/server";
import { createServiceRoleClient, getAuthenticatedServerContext } from "@/lib/amplify/server";
import { sendWebPushNotification } from "@/lib/reminders/webpush";

export async function POST() {
  const { user, error: authError } = await getAuthenticatedServerContext();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: authError || "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const admin = createServiceRoleClient();
    const { data: subs, error } = await admin
      .from("push_subscriptions")
      .select("id, endpoint, public_key, auth_key")
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    if (!subs || subs.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No active push subscriptions found for your account." },
        { status: 404 }
      );
    }

    let sent = 0;
    let expiredRemoved = 0;
    const errors: string[] = [];

    for (const sub of subs) {
      const res = await sendWebPushNotification(sub, {
        title: "StreakPilot Test Notification",
        body: "Push notifications are active! You will receive timely reminders before your streaks reset.",
        url: "/dashboard",
        tag: "streakpilot-test",
      });

      if (res.success) {
        sent += 1;
        await admin
          .from("push_subscriptions")
          .update({ last_used_at: new Date().toISOString() })
          .eq("id", sub.id);
      } else if (res.expired) {
        expiredRemoved += 1;
        await admin.from("push_subscriptions").delete().eq("id", sub.id);
      } else if (res.error) {
        errors.push(res.error);
      }
    }

    return NextResponse.json({
      ok: sent > 0,
      sent,
      expiredRemoved,
      errors,
    });
  } catch (err) {
    console.error("Test notification error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to dispatch test notification." },
      { status: 500 }
    );
  }
}
