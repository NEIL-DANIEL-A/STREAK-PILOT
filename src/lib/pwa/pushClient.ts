"use client";

import { getBackendClient } from "@/lib/amplify/client";

export type PushPermissionState =
  | "unsupported"
  | "default"
  | "granted"
  | "denied";

export function getNotificationPermissionState(): PushPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  return navigator.serviceWorker.register("/sw.js", { scope: "/" });
}

export async function subscribeToPushNotifications(
  userId: string,
  deviceName = "Web Browser"
): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === "undefined" || !("PushManager" in window)) {
    return { ok: false, error: "Push notifications are not supported in this browser." };
  }

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapidPublicKey) {
    return {
      ok: false,
      error: "VAPID public key is not configured. Add NEXT_PUBLIC_VAPID_PUBLIC_KEY to your environment.",
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return { ok: false, error: "Notification permission was not granted." };
  }

  const reg = await registerServiceWorker();
  if (!reg) {
    return { ok: false, error: "Service worker registration failed." };
  }

  await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
  });

  const json = sub.toJSON();
  const p256dh = json.keys?.p256dh ?? "";
  const auth = json.keys?.auth ?? "";

  const backend = getBackendClient();
  const { error } = await backend.from("push_subscriptions").upsert(
    {
      user_id: userId,
      device_name: deviceName,
      endpoint: sub.endpoint,
      public_key: p256dh,
      auth_key: auth,
    },
    { onConflict: "user_id,endpoint" }
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

/** The push address of the device in use, if notifications are on here. */
export async function currentPushEndpoint(): Promise<string | null> {
  const reg = await navigator.serviceWorker?.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  return sub?.endpoint ?? null;
}
