"use client";

import { createClient } from "@aws-amplifygen3/backend-client-js";

let browserClient: ReturnType<typeof createClient> | undefined;

export function isBackendConfigured(): boolean {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  return Boolean(url && key && url.trim().length > 0 && key.trim().length > 0);
}

/**
 * Returns the singleton Amplify Gen 3 browser client.
 * Uses `sessionStore: 'cookie'` so Next.js route handlers and server components
 * can also read the authenticated session via `createServerAuth`.
 */
export function getBackendClient() {
  if (!browserClient) {
    const url = process.env.AMPLIFY_BACKEND_URL || "http://localhost:3001";
    const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || "hpk_v1.local";
    browserClient = createClient(url, key, {
      auth: {
        sessionStore: "cookie",
      },
    });
  }
  return browserClient;
}
