import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/amplify/server";
// Email reminders are switched off for now.
// import { createAuthAdminClient } from "@/lib/amplify/server";
// import { eveningEmailTasks, sendReminderEmail } from "@/lib/reminders/email";
import { computePendingReminders } from "@/lib/reminders/scheduler";
import { sendWebPushNotification } from "@/lib/reminders/webpush";
import type { ActivityRecord, ChallengeRule } from "@/lib/engine";

/**
 * Scheduled Reminder Dispatch Endpoint
 * Triggered by Amazon EventBridge Scheduler -> AWS Lambda worker (or cron).
 * Requires `Authorization: Bearer <REMINDER_WORKER_SECRET>`.
 */
export async function POST(request: NextRequest) {
  const workerSecret = process.env.REMINDER_WORKER_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!workerSecret || authHeader !== `Bearer ${workerSecret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const admin = createServiceRoleClient();

  try {
    const { data: prefs, error: prefsError } = await admin
      .from("reminder_preferences")
      .select("*");

    if (prefsError) {
      return NextResponse.json({ ok: false, error: prefsError.message }, { status: 500 });
    }

    let totalSent = 0;
    // let totalEmailed = 0;
    // let totalEmailFailed = 0;
    // const appUrl = (process.env.STREAKPILOT_URL || request.nextUrl.origin).replace(/\/$/, "");
    let totalExpiredRemoved = 0;
    let totalReadFailed = 0;

    for (const pref of prefs ?? []) {
      const userId = pref.user_id as string;

      // Only the running day or week matters. An unbounded read would be cut off
      // by the row limit and resend old reminders.
      const logsSince = new Date(now.getTime() - 8 * 86_400_000).toISOString();
      const results = await Promise.all([
        admin.from("user_challenges").select("id, status, start_date, end_date, timezone").eq("user_id", userId).eq("status", "active"),
        admin.from("achievements").select("*").eq("user_id", userId).eq("status", "active"),
        admin.from("activity_records").select("*").eq("user_id", userId),
        admin.from("notification_logs").select("idempotency_key, notification_type, delivery_status").eq("user_id", userId).gte("scheduled_at", logsSince),
        admin.from("push_subscriptions").select("id, endpoint, public_key, auth_key").eq("user_id", userId),
      ]);
      const readError = results.find((r) => r.error)?.error;
      if (readError) {
        // Without these, a finished task or a sent reminder would go out again.
        console.error("Reminder read failed:", readError.message);
        totalReadFailed += 1;
        continue;
      }
      const [{ data: challenges }, { data: achievements }, { data: records }, { data: logs }, { data: subs }] = results;

      if (!challenges || challenges.length === 0) {
        continue;
      }

      const challengeMap = new Map(challenges.map((c) => [c.id, c]));
      const rules: ChallengeRule[] = (achievements ?? [])
        .filter((a) => challengeMap.has(a.challenge_id) && a.rule_configuration?.badgeId)
        .map((a) => {
          const ch = challengeMap.get(a.challenge_id)!;
          return {
            id: a.id,
            challengeId: a.challenge_id,
            title: a.title,
            description: a.description,
            ruleType: a.rule_type,
            frequency: a.frequency,
            requiredActivity: a.required_activity,
            targetValue: a.target_value,
            startDate: ch.start_date,
            endDate: ch.end_date,
            timezone: ch.timezone || pref.timezone || "UTC",
            ...(a.rule_configuration || {}),
          };
        });

      const mappedRecords: ActivityRecord[] = (records ?? []).map((r) => ({
        id: r.id,
        achievementId: r.achievement_id,
        completedAt: r.completed_at,
        activityDate: r.activity_date,
        source: r.source_reference,
        idempotencyKey: r.idempotency_key,
      }));

      // A failed push is tried again next run. An email is claimed once a day.
      const sentKeys = new Set(
        (logs ?? [])
          .filter((l) => l.delivery_status !== "failed" || l.notification_type === "email")
          .map((l) => l.idempotency_key as string)
      );
      // Email reminders are switched off for now.
      // // Evening email to the sign-up address, independent of push.
      // if (pref.daily_preferences?.emailEnabled ?? true) {
      //   const { data: profile, error: profileError } = await admin
      //     .from("profiles")
      //     .select("last_seen_at")
      //     .eq("id", userId)
      //     .maybeSingle();
      //   const tasks =
      //     profileError || !profile
      //       ? null
      //       : eveningEmailTasks({
      //           now,
      //           lastSeenAt: profile.last_seen_at,
      //           timezone: pref.timezone || "UTC",
      //           eveningHour: pref.daily_preferences?.eveningHour ?? 20,
      //           rules,
      //           records: mappedRecords,
      //         });
      //   const key = `email:${userId}:${now.toISOString().slice(0, 10)}`;
      //   if (profileError) totalEmailFailed += 1;
      //   if (tasks && !sentKeys.has(key)) {
      //     // Claim the day first, so overlapping runs cannot send it twice.
      //     const { error: claimError } = await admin.from("notification_logs").insert({
      //       user_id: userId,
      //       notification_type: "email",
      //       idempotency_key: key,
      //       scheduled_at: now.toISOString(),
      //       delivery_status: "pending",
      //     });
      //     if (!claimError) {
      //       // The address comes from the sign-up account, never from editable profile data.
      //       const { data } = await createAuthAdminClient().getUser({ id: userId });
      //       const res = data.user?.email && data.user.emailVerified
      //         ? await sendReminderEmail(data.user.email, tasks, appUrl)
      //         : { success: false, error: "No verified email on the account" };
      //       if (res.success) totalEmailed += 1;
      //       else totalEmailFailed += 1;
      //       await admin
      //         .from("notification_logs")
      //         .update({
      //           delivered_at: res.success ? now.toISOString() : null,
      //           delivery_status: res.success ? "sent" : "failed",
      //           error_message: res.success ? null : res.error,
      //         })
      //         .eq("idempotency_key", key);
      //     }
      //   }
      // }

      if (!pref.enabled || !subs || subs.length === 0) continue;

      const candidates = computePendingReminders(
        {
          userId,
          enabled: Boolean(pref.enabled),
          timezone: pref.timezone || "UTC",
          pushHours: pref.daily_preferences?.pushHours ?? [],
        },
        rules,
        mappedRecords,
        sentKeys,
        now
      );

      for (const candidate of candidates) {
        let delivered = false;
        let lastError: string | undefined;

        for (const sub of subs) {
          const res = await sendWebPushNotification(sub, {
            title: candidate.title,
            body: candidate.body,
            url: candidate.url,
            icon: candidate.icon,
            tag: candidate.idempotencyKey,
          });

          if (res.success) {
            delivered = true;
            totalSent += 1;
            await admin
              .from("push_subscriptions")
              .update({ last_used_at: now.toISOString() })
              .eq("id", sub.id);
          } else if (res.expired) {
            totalExpiredRemoved += 1;
            await admin.from("push_subscriptions").delete().eq("id", sub.id);
          } else {
            lastError = res.error;
          }
        }

        await admin.from("notification_logs").upsert({
          user_id: userId,
          achievement_id: candidate.achievementId ?? null,
          notification_type: candidate.urgency,
          idempotency_key: candidate.idempotencyKey,
          scheduled_at: now.toISOString(),
          delivered_at: delivered ? now.toISOString() : null,
          delivery_status: delivered ? "sent" : "failed",
          error_message: delivered ? null : lastError ?? "Delivery failed",
        }, { onConflict: "user_id,idempotency_key" });
      }
    }

    return NextResponse.json({
      ok: true,
      totalSent,
      totalExpiredRemoved,
      totalReadFailed,
      timestamp: now.toISOString(),
    });
  } catch (err) {
    console.error("Reminder dispatch error:", err);
    return NextResponse.json({ ok: false, error: "Dispatch failed" }, { status: 500 });
  }
}
