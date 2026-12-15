/**
 * AWS Lambda worker triggered by Amazon EventBridge Scheduler (e.g. every 15 minutes).
 * Invokes StreakPilot's `/api/reminders/dispatch` endpoint using the configured
 * `STREAKPILOT_URL` and `REMINDER_WORKER_SECRET` environment variables.
 */
export const handler = async () => {
  const baseUrl = process.env.STREAKPILOT_URL;
  const secret = process.env.REMINDER_WORKER_SECRET;

  if (!baseUrl || !secret) {
    throw new Error("STREAKPILOT_URL and REMINDER_WORKER_SECRET must be set.");
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/reminders/dispatch`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
  });

  const body = await response.json();
  if (!response.ok) {
    console.error("Reminder dispatch failed:", response.status, body);
    throw new Error(`Reminder dispatch failed with status ${response.status}`);
  }

  console.log("Reminder dispatch completed:", body);
  return body;
};
