import { DateTime } from "luxon";
import nodemailer from "nodemailer";
import {
  activeTierRules,
  evaluateRule,
  expandBadgeRecords,
  getBadge,
  getDailyPeriodWindow,
  normalizeTimezone,
  type ActivityRecord,
  type ChallengeRule,
} from "@/lib/engine";
import { isWithinQuietHours, reminderDeadline, type QuietHoursConfig } from "./scheduler";

export interface EveningEmailInput {
  now: Date;
  /** When the user last opened the app. */
  lastSeenAt: string | null;
  timezone: string;
  eveningHour: number;
  quietHours: QuietHoursConfig;
  rules: ChallengeRule[];
  records: ActivityRecord[];
}

/**
 * What to put in tonight's email, or null if none is due. It goes only to someone
 * who has not opened the app since the Builder Center day (UTC) began, from their
 * evening hour, or earlier when the reset or quiet hours would come first.
 */
export function eveningEmailTasks(input: EveningEmailInput): string[] | null {
  const { now, lastSeenAt, timezone, eveningHour, quietHours, rules } = input;
  if (isWithinQuietHours(now, timezone, quietHours)) return null;

  const day = getDailyPeriodWindow(now, "UTC");
  const start = new Date(day.startUtc);
  const end = new Date(day.endUtc);
  if (lastSeenAt && new Date(lastSeenAt) >= start) return null;

  const deadline = reminderDeadline(end, timezone, quietHours);
  const local = DateTime.fromJSDate(now).setZone(normalizeTimezone(timezone));
  const evening = [-1, 0, 1]
    .map((d) => local.plus({ days: d }).set({ hour: eveningHour, minute: 0, second: 0 }).toJSDate())
    .find((at) => at >= start && at < end);
  const sendFrom =
    evening && evening.getTime() <= deadline.getTime() - 3_600_000
      ? evening
      : new Date(deadline.getTime() - 3 * 3_600_000);
  if (now < sendFrom || now >= end) return null;

  const records = expandBadgeRecords(rules, input.records);
  const tasks = activeTierRules(rules, records, now)
    .filter((rule) => {
      if (!rule.badgeId || (rule.frequency !== "daily" && rule.frequency !== "weekly")) return false;
      const ev = evaluateRule(rule, records, now);
      if (ev.isCompletedForCurrentPeriod) return false;
      // Weekly tasks are only urgent on the last day of the week.
      const hoursLeft = (new Date(ev.currentPeriodEnd).getTime() - now.getTime()) / 3_600_000;
      return rule.frequency === "daily" || hoursLeft <= 30;
    })
    .map((rule) => getBadge(rule.badgeId)!.action);

  return tasks.length > 0 ? tasks : null;
}

/** Sends through Gmail's SMTP server, signed in with an app password. */
export async function sendReminderEmail(
  to: string,
  tasks: string[],
  appUrl: string
): Promise<{ success: boolean; error?: string }> {
  const user = process.env.GMAIL_USER;
  // Google shows app passwords in groups of four; the spaces are not part of it.
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!user || !pass) {
    return { success: false, error: "GMAIL_USER and GMAIL_APP_PASSWORD are not configured." };
  }

  const text = [
    "You have not checked in today. Still to do on Builder Center:",
    "",
    ...tasks.map((t) => `- ${t}`),
    "",
    `Tick them off: ${appUrl}/dashboard`,
    "A streak that is not ticked before reset starts again from day 1.",
    "",
    `Turn this email off: ${appUrl}/notifications`,
  ].join("\n");

  try {
    await nodemailer
      .createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user, pass },
        connectionTimeout: 10_000,
        socketTimeout: 15_000,
      })
      .sendMail({
        from: { name: "StreakPilot", address: user },
        to,
        subject: "Your Builder Center streak resets soon",
        text,
      });
    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Email failed" };
  }
}
