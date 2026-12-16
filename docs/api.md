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
Called by the scheduled Lambda worker (`aws/lambda/reminder-worker.ts`). For each user it sends at most one evening email a day through Gmail SMTP, then any due Web Push reminders. See [reminders](./ARCHITECTURE_AND_GUIDE.md#reminders).

- **Auth:** Required `Authorization: Bearer <REMINDER_WORKER_SECRET>`
- **Responses:**
  - `200 OK`: `{ "ok": true, "totalSent": 3, "totalEmailed": 1, "totalEmailFailed": 0, "totalSkippedQuiet": 1, "totalExpiredRemoved": 0, "timestamp": "..." }`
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

- `profiles`: name, email, timezone, `last_seen_at`
- `challenge_templates` and `challenge_template_rules`: public, read only
- `user_challenges`: the user's badge tracker
- `achievements`: one row per badge
- `activity_records`: check-ins
- `reminder_preferences`: push, email and quiet-hour settings
- `push_subscriptions`: devices
- `notification_logs`: what was sent
