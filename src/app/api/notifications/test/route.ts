import { NextResponse } from "next/server";
import { createServiceRoleClient, getAuthenticatedServerContext } from "@/lib/amplify/server";
import { rowsToRecords, rowsToRules } from "@/lib/reminders/rows";
import { testReminder } from "@/lib/reminders/scheduler";
import { sendWebPushNotification } from "@/lib/reminders/webpush";

export async function POST(request: Request) {
  const { user, error: authError } = await getAuthenticatedServerContext();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: authError || "Unauthorized" },
      { status: 401 }
    );
  }

  const { endpoint } = (await request.json().catch(() => ({}))) as { endpoint?: unknown };
  if (typeof endpoint !== "string" || !endpoint) {
    return NextResponse.json(
      { ok: false, error: "Turn on notifications for this device first." },
      { status: 400 }
    );
  }

  try {
    const admin = createServiceRoleClient();
    const { data: subs, error } = await admin
      .from("push_subscriptions")
      .select("id, endpoint, public_key, auth_key")
      .eq("user_id", user.id)
      .eq("endpoint", endpoint);

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    if (!subs || subs.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Turn on notifications for this device first." },
        { status: 404 }
      );
    }

    const [prefs, challenges, achievements, records] = await Promise.all([
      admin.from("reminder_preferences").select("timezone").eq("user_id", user.id),
      admin.from("user_challenges").select("id, start_date, end_date, timezone").eq("user_id", user.id).eq("status", "active"),
      admin.from("achievements").select("*").eq("user_id", user.id).eq("status", "active"),
      admin.from("activity_records").select("*").eq("user_id", user.id),
    ]);
    const readError = [prefs, challenges, achievements, records].find((r) => r.error)?.error;
    if (readError) {
      return NextResponse.json({ ok: false, error: readError.message }, { status: 500 });
    }
    const timezone = prefs.data?.[0]?.timezone || "UTC";
    const reminder = testReminder(
      rowsToRules(challenges.data ?? [], achievements.data ?? [], timezone),
      rowsToRecords(records.data ?? []),
      timezone
    );

    let sent = 0;
    let expiredRemoved = 0;
    const errors: string[] = [];

    for (const sub of subs) {
      const res = await sendWebPushNotification(sub, {
        ...reminder,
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
