import { beforeEach, describe, expect, it, vi } from "vitest";

const mockSetVapidDetails = vi.fn();
const mockSendNotification = vi.fn();

vi.mock("web-push", () => ({
  setVapidDetails: (...args: unknown[]) => mockSetVapidDetails(...args),
  sendNotification: (...args: unknown[]) => mockSendNotification(...args),
}));

import { sendWebPushNotification } from "../webpush";

describe("Web Push VAPID Delivery", () => {
  const sampleSub = {
    id: "sub-1",
    endpoint: "https://fcm.googleapis.com/fcm/send/abc",
    public_key: "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8",
    auth_key: "tBHItJI5svbpez7KI4CCXg",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
  });

  it("returns safe error when VAPID keys are not configured", async () => {
    const res = await sendWebPushNotification(sampleSub, {
      title: "Test",
      body: "Body",
    });
    expect(res.success).toBe(false);
    expect(res.expired).toBe(false);
    expect(res.error).toMatch(/VAPID keys/i);
  });

  it("sends push notification when VAPID keys are configured", async () => {
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "pub-key";
    process.env.VAPID_PRIVATE_KEY = "priv-key";
    mockSendNotification.mockResolvedValue({ statusCode: 201 });

    const res = await sendWebPushNotification(sampleSub, {
      title: "Streak Reminder",
      body: "Complete login",
      url: "/dashboard",
    });

    expect(mockSetVapidDetails).toHaveBeenCalledTimes(1);
    expect(res).toEqual({ success: true, expired: false, statusCode: 201 });
  });

  it("flags 410 Gone and 404 Not Found as expired subscriptions", async () => {
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "pub-key";
    process.env.VAPID_PRIVATE_KEY = "priv-key";
    mockSendNotification.mockRejectedValue({ statusCode: 410, message: "Gone" });

    const res = await sendWebPushNotification(sampleSub, {
      title: "Test",
      body: "Body",
    });

    expect(res.success).toBe(false);
    expect(res.expired).toBe(true);
    expect(res.statusCode).toBe(410);
  });
});
