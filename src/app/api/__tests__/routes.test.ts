import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockGetAuth = vi.fn();
const mockCreateServiceRole = vi.fn();
const mockCreateAuthAdmin = vi.fn();
const mockSendPush = vi.fn();

vi.mock("@/lib/amplify/server", () => ({
  getAuthenticatedServerContext: () => mockGetAuth(),
  createServiceRoleClient: () => mockCreateServiceRole(),
  createAuthAdminClient: () => mockCreateAuthAdmin(),
}));

vi.mock("@/lib/reminders/webpush", () => ({
  sendWebPushNotification: (...args: unknown[]) => mockSendPush(...args),
}));

import { GET as healthGET } from "../health/route";
import { POST as testNotifPOST } from "../notifications/test/route";
import { DELETE as deleteAccountDELETE } from "../account/delete/route";
import { POST as dispatchPOST } from "../reminders/dispatch/route";

const testRequest = () =>
  new Request("http://localhost:3000/api/notifications/test", {
    method: "POST",
    body: JSON.stringify({ endpoint: "https://push.example/1" }),
  });

describe("API Route Handlers Security & Behavior", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.REMINDER_WORKER_SECRET = "test-worker-secret";
  });

  it("GET /api/health returns service status", async () => {
    const res = await healthGET();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.service).toBe("streakpilot");
  });

  it("POST /api/notifications/test rejects unauthorized users with 401", async () => {
    mockGetAuth.mockResolvedValue({ user: null, error: "Unauthorized" });
    const res = await testNotifPOST(testRequest());
    expect(res.status).toBe(401);
  });

  it("POST /api/notifications/test sends push and removes expired 410 subscriptions", async () => {
    mockGetAuth.mockResolvedValue({ user: { id: "user-123" }, error: null });

    const eqDelete = vi.fn().mockResolvedValue({ error: null });
    const eqUpdate = vi.fn().mockResolvedValue({ error: null });
    const eqSelect = vi.fn().mockResolvedValue({
      data: [
        { id: "sub-1", endpoint: "https://push.example/1", public_key: "p1", auth_key: "a1" },
        { id: "sub-2", endpoint: "https://push.example/2", public_key: "p2", auth_key: "a2" },
      ],
      error: null,
    });

    mockCreateServiceRole.mockReturnValue({
      from: (table: string) => ({
        select: () => ({
          eq: () =>
            table === "push_subscriptions"
              ? { eq: eqSelect }
              : Object.assign(Promise.resolve({ data: [], error: null }), {
                  eq: async () => ({ data: [], error: null }),
                }),
        }),
        update: () => ({ eq: eqUpdate }),
        delete: () => ({ eq: eqDelete }),
      }),
    });

    mockSendPush
      .mockResolvedValueOnce({ success: true, expired: false, statusCode: 201 })
      .mockResolvedValueOnce({ success: false, expired: true, statusCode: 410 });

    const res = await testNotifPOST(testRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    // Only the device that asked is looked up.
    expect(eqSelect).toHaveBeenCalledWith("endpoint", "https://push.example/1");
    expect(body.sent).toBe(1);
    expect(body.expiredRemoved).toBe(1);
    expect(eqDelete).toHaveBeenCalledWith("id", "sub-2");
  });

  it("DELETE /api/account/delete rejects unauthorized users with 401", async () => {
    mockGetAuth.mockResolvedValue({ user: null, error: "Unauthorized" });
    const res = await deleteAccountDELETE();
    expect(res.status).toBe(401);
  });

  it("POST /api/reminders/dispatch rejects missing or invalid bearer secret with 401", async () => {
    const reqNoAuth = new NextRequest("http://localhost:3000/api/reminders/dispatch", {
      method: "POST",
    });
    const res1 = await dispatchPOST(reqNoAuth);
    expect(res1.status).toBe(401);

    const reqWrongAuth = new NextRequest("http://localhost:3000/api/reminders/dispatch", {
      method: "POST",
      headers: { authorization: "Bearer wrong-secret" },
    });
    const res2 = await dispatchPOST(reqWrongAuth);
    expect(res2.status).toBe(401);
  });
});
