/**
 * Verifies Amplify Gen 3 Auth + PostgreSQL Row-Level Security (RLS) isolation
 * between two users (User A, User B) and anonymous callers (`anon`).
 *
 * Usage (against local stack or preview deployment — never production):
 *   AMPLIFY_BACKEND_URL=http://localhost:3001 \
 *   AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
 *   CHECK_LOGIN_PASSWORD="StrongTestPassword123!" \
 *   node scripts/check-rls.mjs
 *
 * Clean up test users afterwards with:
 *   aws amplifygen3 local backend user delete --email <email> --yes
 */
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";

const password = process.env.CHECK_LOGIN_PASSWORD;
if (!password || password.length < 8) {
  console.error("CHECK_LOGIN_PASSWORD (min 8 chars) is required.");
  process.exit(1);
}

async function createAndSignIn(tag) {
  const backend = createClientFromEnv();
  const email = `rls-check-${tag}-${Date.now()}@example.com`;
  console.log("Created test user (delete afterwards):", email);

  const signUp = await backend.auth.signUp.email({ email, password, name: `Test ${tag}` });
  if (signUp.error) throw new Error(`signUp failed: ${signUp.error.message}`);

  const signIn = await backend.auth.signIn.email({ email, password });
  if (signIn.error) throw new Error(`signIn failed: ${signIn.error.message}`);

  return backend;
}

const clientA = await createAndSignIn("a");
const clientB = await createAndSignIn("b");
const anonClient = createClientFromEnv();

const ins = await clientA
  .from("user_challenges")
  .insert({
    custom_name: "RLS Isolation Test Challenge",
    category: "Test",
    timezone: "UTC",
  })
  .select()
  .single();

if (ins.error) {
  throw new Error(`Insert failed: ${ins.error.code} ${ins.error.message}`);
}

try {
  const own = (await clientA.from("user_challenges").select("id").eq("id", ins.data.id)).data?.length ?? 0;
  const other = (await clientB.from("user_challenges").select("id").eq("id", ins.data.id)).data?.length ?? 0;
  const anon = (await anonClient.from("user_challenges").select("id").eq("id", ins.data.id)).data?.length ?? 0;

  const ok = own === 1 && other === 0 && anon === 0;
  console.log({ own, other, anon, status: ok ? "PASS" : "FAIL" });
  process.exitCode = ok ? 0 : 1;
} finally {
  await clientA.from("user_challenges").delete().eq("id", ins.data.id);
}
