# StreakPilot API Documentation

StreakPilot combines Next.js Route Handlers (for authenticated server actions and scheduled Web Push dispatch) with the **AWS Amplify Gen 3 Data API** (`/rest`) and **Auth API** (`/auth`).

---

## 1. Next.js Server Route Handlers

### `GET /api/health`
Returns service readiness and whether Amplify Gen 3 backend and VAPID keys are configured.

- **Auth:** Public
- **Response (`200 OK`):**
  ```json
  {
    "ok": true,
    "service": "streakpilot",
    "backendConfigured": true,
    "vapidConfigured": true,
    "timestamp": "2026-12-16T01:55:00.000Z"
  }
  ```

### `POST /api/notifications/test`
Sends a live VAPID Web Push test notification to every subscription registered to the currently authenticated user, and automatically deletes expired (`404`/`410`) push subscriptions.

- **Auth:** Required (Amplify Gen 3 session cookie verified server-side via `createServerAuth`)
- **Responses:**
  - `200 OK`: `{ "ok": true, "sent": 1, "expiredRemoved": 0, "errors": [] }`
  - `401 Unauthorized`: Missing or invalid session
  - `404 Not Found`: No active push subscriptions registered for the user

### `POST /api/reminders/dispatch`
Triggered by **Amazon EventBridge Scheduler + AWS Lambda** (`aws/lambda/reminder-worker.ts`). Evaluates active `reminder_preferences`, checks quiet hours in each user's IANA timezone, computes due rules via `computePendingReminders`, deduplicates via `notification_logs.idempotency_key`, sends Web Push payloads, and prunes expired subscriptions.

- **Auth:** Required `Authorization: Bearer <REMINDER_WORKER_SECRET>`
- **Responses:**
  - `200 OK`: `{ "ok": true, "totalSent": 3, "totalSkippedQuiet": 1, "totalExpiredRemoved": 0, "timestamp": "..." }`
  - `401 Unauthorized`: Missing or mismatched `REMINDER_WORKER_SECRET`

### `DELETE /api/account/delete`
Permanently deletes the authenticated user's Amplify Auth account using `createServerAdmin().deleteUser({ userId })`, cascading deletion across all owned PostgreSQL rows via `on delete cascade`.

- **Auth:** Required (Amplify Gen 3 session cookie verified server-side)
- **Responses:**
  - `200 OK`: `{ "ok": true }`
  - `401 Unauthorized`: Missing or invalid session

---

## 2. Amplify Gen 3 Data API Tables (`/rest`)

Accessed through `@aws-amplifygen3/backend-client-js` (`getBackendClient().from(...)`). All private tables enforce PostgreSQL Row-Level Security (`(select auth.uid()) = user_id`):

- `profiles` — User profile, timezone, theme, onboarding status
- `challenge_templates` & `challenge_template_rules` — Public templates (`select` only for `authenticated, anon`)
- `user_challenges` — User challenge instances
- `achievements` — Rules attached to user challenges
- `activity_records` — Immutable activity completion records
- `reminder_preferences` — Daily/weekly reminder & quiet hours settings
- `push_subscriptions` — Multi-device Web Push endpoints & VAPID public keys
- `notification_logs` — Idempotent notification delivery audit logs
