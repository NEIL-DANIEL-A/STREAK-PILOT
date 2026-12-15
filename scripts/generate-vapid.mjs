/**
 * Generates VAPID keys and a random REMINDER_WORKER_SECRET for local or Amplify deployment.
 * Run: node scripts/generate-vapid.mjs
 */
import crypto from "node:crypto";
import webpush from "web-push";

const vapid = webpush.generateVAPIDKeys();
const workerSecret = crypto.randomBytes(32).toString("hex");

console.log("# Paste these into .env.local or configure via `aws amplifygen3 var set`");
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${vapid.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${vapid.privateKey}`);
console.log("VAPID_SUBJECT=mailto:admin@streakpilot.app");
console.log(`REMINDER_WORKER_SECRET=${workerSecret}`);
