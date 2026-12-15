import { cookies } from "next/headers";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { createServerAuth, createServerAdmin } from "@aws-amplifygen3/auth-js/server";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

export function getBackendEnv() {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  return { url, publishableKey };
}

/**
 * Validates the authenticated user from the incoming request cookies.
 * Never trusts a user_id supplied by the client body.
 */
export async function getAuthenticatedServerContext() {
  const { url, publishableKey } = getBackendEnv();
  if (!url || !publishableKey) {
    return { user: null, session: null, error: "Backend not configured" };
  }

  const cookieStore = await cookies();
  const auth = createServerAuth({
    baseUrl: `${url}/auth`,
    publishableKey,
    cookies: cookieStore,
  });

  const { data, error } = await auth.getSession();
  if (error || !data?.session?.user) {
    return { user: null, session: null, error: error?.message ?? "Unauthorized" };
  }

  return {
    user: data.session.user,
    session: data.session,
    error: null,
  };
}

/**
 * Creates a server-side `service_role` client using AWS SigV4 credentials.
 * Only for background workers (e.g. EventBridge scheduled reminders).
 */
export function createServiceRoleClient() {
  const { url } = getBackendEnv();
  if (!url) {
    throw new Error("AMPLIFY_BACKEND_URL is required for service_role client.");
  }
  return createClient(url, {
    awsCredentialsProvider: fromNodeProviderChain(),
  });
}

/**
 * Creates a server-side `service_role` auth admin client.
 */
export function createAuthAdminClient() {
  const { url } = getBackendEnv();
  if (!url) {
    throw new Error("AMPLIFY_BACKEND_URL is required for createServerAdmin.");
  }
  return createServerAdmin({
    baseUrl: `${url}/auth`,
  });
}
