import { sendNotification, setVapidDetails } from "web-push";

export interface PushSubscriptionRecord {
  id: string;
  endpoint: string;
  public_key: string;
  auth_key: string;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  /** Falls back to the logo in public/sw.js. */
  icon?: string;
  tag?: string;
}

export interface PushSendResult {
  success: boolean;
  expired: boolean;
  statusCode?: number;
  error?: string;
}

function configureVapid(): boolean {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@streakpilot.app";

  if (!publicKey || !privateKey) {
    return false;
  }

  setVapidDetails(subject, publicKey, privateKey);
  return true;
}

/**
 * Sends a Web Push notification using VAPID authentication.
 * Detects 404/410 responses from push services so expired subscriptions can be removed.
 */
export async function sendWebPushNotification(
  sub: PushSubscriptionRecord,
  payload: PushPayload
): Promise<PushSendResult> {
  if (!configureVapid()) {
    return {
      success: false,
      expired: false,
      error: "VAPID keys are not configured on the server.",
    };
  }

  try {
    const response = await sendNotification(
      {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.public_key,
          auth: sub.auth_key,
        },
      },
      JSON.stringify(payload)
    );

    return {
      success: true,
      expired: false,
      statusCode: response.statusCode,
    };
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode: number }).statusCode)
        : undefined;
    const message = err instanceof Error ? err.message : "Push delivery failed";
    const expired = statusCode === 404 || statusCode === 410;

    return {
      success: false,
      expired,
      statusCode,
      error: message,
    };
  }
}
