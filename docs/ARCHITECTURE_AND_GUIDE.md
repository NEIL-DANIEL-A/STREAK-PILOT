# StreakPilot — Architecture, Algorithms, Amplify Gen 3 & Developer Guide

This guide explains how **StreakPilot** works end to end, the exact algorithms powering its streak and reminder engines, how **AWS Amplify Gen 3** is integrated, how to operate and manage the deployed application, and how to develop inside this codebase safely.

---

## Table of Contents

1. [System Overview & How the App Works](#1-system-overview--how-the-app-works)
2. [Core Algorithms in Detail](#2-core-algorithms-in-detail)
3. [How AWS Amplify Gen 3 Is Used](#3-how-aws-amplify-gen-3-is-used)
4. [Database Schema & Row-Level Security](#4-database-schema--row-level-security)
5. [How to Manage the Application](#5-how-to-manage-the-application)
6. [How to Work in This Codebase](#6-how-to-work-in-this-codebase)

---

## 1. System Overview & How the App Works

StreakPilot is a Next.js App Router (TypeScript + Tailwind CSS v4) Progressive Web Application backed by **AWS Amplify Gen 3** (managed PostgreSQL 17, Authentication, Row-Level Security, and PostgREST-compatible Data API) plus VAPID Web Push notifications.

### High-Level Request & Data Flow

```mermaid
flowchart TD
  Browser["Browser / Installed PWA"]
  SW["Service Worker (public/sw.js)"]
  Provider["StreakPilotProvider (Client State)"]
  NextUI["Next.js App Router Pages"]
  NextAPI["Next.js Route Handlers (/api/*)"]
  AmplifyAuth["Amplify Gen 3 Auth (/auth)"]
  AmplifyData["Amplify Gen 3 Data API (/rest -> PostgreSQL 17)"]
  Scheduler["EventBridge Scheduler -> AWS Lambda"]
  PushSvc["Browser Push Service (FCM / Apple / Mozilla)"]

  Browser --> NextUI
  NextUI --> Provider
  Provider -->|Authenticated Mode| AmplifyAuth
  Provider -->|Authenticated Mode| AmplifyData
  Provider -->|Demo Mode| DemoData["Fictional Demo Dataset (In-Memory)"]
  NextUI --> NextAPI
  NextAPI -->|createServerAuth / createServiceRoleClient| AmplifyData
  Scheduler -->|POST /api/reminders/dispatch| NextAPI
  NextAPI -->|web-push VAPID| PushSvc
  PushSvc -->|Push Event| SW
  SW -->|Notification Click| Browser
```

### Dual Execution Modes (Authenticated vs. Demo Mode)

The global React context [StreakPilotProvider.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/components/providers/StreakPilotProvider.tsx) manages two strictly isolated modes:

1. **Authenticated Mode (Production / Local Stack):**
   - On load, `refreshWorkspace()` calls `getBackendClient().auth.getSession()`.
   - If a valid session exists, [repository.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/data/repository.ts) fetches `profiles`, `user_challenges`, `achievements`, and `activity_records` directly from Amplify's Data API (`/rest`), filtered automatically by PostgreSQL Row-Level Security.
   - Completing a task inserts an immutable row into `activity_records` and refreshes workspace state.
2. **Interactive Demo Mode:**
   - Triggered from the landing page ("Try Interactive Demo") or auth screen.
   - Loads fictional sample data from [demo.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/data/demo.ts) (e.g., a 27-day login streak with today pending, a 5-day like streak, a pending weekly poll, and 14/20 articles read).
   - All mutations stay in React state (`demoState`) and **never** touch real user database tables.

### Application Routes

| Route | File | Purpose |
|---|---|---|
| `/` | [page.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/app/page.tsx) | Public landing page, problem overview, live preview card, PWA install CTA, Demo Mode entry |
| `/auth` | [auth/page.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/app/auth/page.tsx) | Sign up, email/password sign-in, password reset via Amplify Gen 3 Auth |
| `/onboarding` | [onboarding/page.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/app/onboarding/page.tsx) | Display name, browser-detected IANA timezone, template selection, push permission opt-in |
| `/dashboard` | [dashboard/page.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/app/dashboard/page.tsx) | KPIs, Today's Actions (one-click check-in), Urgent Actions, Reward Milestone Tracker |
| `/challenges` | [challenges/page.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/app/challenges/page.tsx) | Manage active/paused challenges, instantiate templates, create custom challenges |
| `/achievements` | [achievements/page.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/app/achievements/page.tsx) | Detailed rule progress across all 7 rule types and manual activity logging |
| `/calendar` | [calendar/page.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/app/calendar/page.tsx) | Weekly planner showing recurring daily tasks, Sunday resets, and completed days |
| `/streaks` | [streaks/page.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/app/streaks/page.tsx) | Current/longest streak stats and 84-day (12-week) timezone-aware heatmap |
| `/notifications` | [notifications/page.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/app/notifications/page.tsx) | Web Push subscription status, test notification trigger, quiet hours, advance window |
| `/settings` | [settings/page.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/app/settings/page.tsx) | Profile info, dark/light theme toggle, logout, and account deletion |

All private routes wrap their content in [AuthGuard.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/components/auth/AuthGuard.tsx) and [AppShell.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/components/layout/AppShell.tsx).

---

## 2. Core Algorithms in Detail

All business logic lives outside React components inside pure TypeScript modules (`src/lib/engine/` and `src/lib/reminders/`).

### 2.1 Timezone & Period Boundary Algorithm ([timezone.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/engine/timezone.ts))

StreakPilot stores all timestamps in **UTC** in PostgreSQL (`timestamptz`), but calculates logical periods in each challenge's configured **IANA timezone** (e.g., `UTC`, `Asia/Kolkata`, `America/New_York`) using `luxon`. It never uses naive fixed-hour offset math, which breaks during Daylight Saving Time (DST).

#### Daily Period Window (`getDailyPeriodWindow`)
Given an instant $t_{\text{utc}}$, an IANA timezone $Z$, and `dailyResetHour` $H \in [0, 23]$ (default `0`):
1. Convert $t_{\text{utc}}$ into a Luxon `DateTime` in zone $Z$: `zoned`.
2. Compute `logicalStart` at hour $H$, minute `0`, second `0` on `zoned`'s calendar date.
3. If `zoned < logicalStart` (e.g., it is `02:00` local time and reset is at `04:00`), subtract 1 calendar day from `logicalStart`.
4. `logicalEnd = logicalStart.plus({ days: 1 })`.
   - On DST spring-forward days, `logicalEnd - logicalStart` is automatically **23 hours**.
   - On DST fall-back days, `logicalEnd - logicalStart` is automatically **25 hours**.
5. Emit period key `yyyy-MM-dd` (e.g. `2026-12-15`) and UTC ISO bounds `[startUtc, endUtc]`.

#### Weekly Period Window (`getWeeklyPeriodWindow`)
Given $t_{\text{utc}}$, timezone $Z$, `weekStartDay` $W \in \{1..7\}$ (ISO weekday: `1` = Monday, default `1`), and `dailyResetHour` $H$:
1. Shift `effective` back by 1 day if `zoned < todayReset`.
2. Compute `diffDays = (effective.weekday - W + 7) % 7`.
3. `weekStart` = `effective.minus({ days: diffDays })` at hour $H$.
4. `weekEnd = weekStart.plus({ weeks: 1 })`.
5. Emit stable period key `WEEK:yyyy-MM-dd` using `weekStart`'s local date.

### 2.2 Rule Evaluation & Streak Recalculation ([evaluator.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/engine/evaluator.ts))

Rather than storing a fragile mutable `streak_count` integer in the database, StreakPilot **recalculates streaks deterministically from immutable `activity_records`**.

1. **Deduplication (`deduplicateRecords`):**
   - Filters records to `r.achievementId === rule.id`.
   - Deduplicates by `idempotencyKey` (if present) or `id`, then sorts chronologically by `completedAt`.
2. **Bucket Mapping:**
   - Every record is mapped to a daily key (`completedDailyKeys`) and a rule period key (`completedPeriodKeys`, which is weekly for `WEEKLY_STREAK` / `CONSECUTIVE_WEEKLY` / weekly `FLEXIBLE_RECURRING`, and daily otherwise).
   - Multiple check-ins within the same logical day or week collapse into a single period completion in the `Set`.
3. **Longest & Current Streak Calculation:**
   - **Longest streak:** Scans sorted `completedPeriodKeys`. If `k === nextPeriodKey(prevKey, tz)`, increment `run`; otherwise reset `run = 1`.
   - **Current streak:** Starts at `currentWindow.key` if today/this week is already completed, or `stepBack(currentWindow.key)` (yesterday / last week) if the current period is still open. Walks backward through `completedPeriodKeys` one period at a time while keys exist. If the previous period was missed, `currentStreak` is `0`.
4. **Missed Dates:**
   - For daily rules, iterates day-by-day from `startDate` to `yesterday` (capped by `endDate` or 1,000 days) and records any day key absent from `completedDailyKeys`.
5. **Completion & Progress by `RuleType`:**
   - `DAILY_STREAK`: `currentProgress = max(currentStreak, longestStreak)`; complete when `longestStreak >= targetValue`.
   - `WEEKLY_STREAK` / `CONSECUTIVE_WEEKLY`: `currentProgress = max(currentStreak, longestStreak)`; complete when `longestStreak >= (requiredConsecutivePeriods ?? targetValue)`.
   - `ONE_TIME`: `currentProgress = records.length > 0 ? 1 : 0`; complete when `>= 1`.
   - `CUMULATIVE_COUNT` / `MILESTONE` / `FLEXIBLE_RECURRING`: `currentProgress = records.length`; complete when `>= targetValue`.
6. **Strict `streakAtRisk` Guard:**
   - `streakAtRisk` is `true` **only** when:
     `(isDaily || isWeekly) && currentStreak > 0 && !isCompletedForCurrentPeriod && !isDeadlinePassed`.
   - StreakPilot never falsely claims a streak is at risk if `currentStreak === 0`.

### 2.3 Deterministic Task Prioritization ([prioritizer.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/engine/prioritizer.ts))

`prioritizeTasks(challenges, records, now)` evaluates every rule inside `active` challenges (skipping already-completed achievements) and assigns a transparent score $S \in [0, 100]$:

- **Already completed for current period:** `score = 5` (`"Completed for the current period."`).
- **Incomplete for current period:** Starts at `base = 20`, then adds:
  - `+35` if `streakAtRisk` is `true`
  - Deadline urgency (`hoursRemaining` until `nextDueAt`):
    - `<= 3h`: `+40`
    - `<= 12h`: `+25`
    - `<= 36h`: `+15`
  - `+10` if `ruleType` is `WEEKLY_STREAK` or `CONSECUTIVE_WEEKLY`
  - `+10` if `nextMilestone - currentProgress <= 2`
- **Priority Tiers:**
  - `score >= 75` → `critical`
  - `score >= 50` → `high`
  - `score >= 30` → `medium`
  - `score < 30` → `low`
- **Sorting:** Incomplete tasks always sort before completed tasks, then descending by `priorityScore`. Every task includes a concatenated human-readable `reason` explaining why it received that rank.

### 2.4 Smart Reminder & Duplicate Prevention ([scheduler.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/reminders/scheduler.ts))

1. **Quiet Hours (`isWithinQuietHours`):**
   - Reads the user's local hour in their IANA timezone via Luxon.
   - Handles both daytime ranges (`startHour < endHour`) and overnight wrap ranges (e.g., `22:00` to `07:00`: `localHour >= startHour || localHour < endHour`).
2. **Candidate Filtering (`computePendingReminders`):**
   - Skips disabled users or users currently in quiet hours.
   - Runs `evaluateRule()` for each active rule using `rule.reminderConfig.advanceHours ?? profile.advanceHours` (default `6` hours).
   - Emits a candidate only if `shouldSendReminder && !isCompletedForCurrentPeriod`.
3. **Idempotency Keys:**
   - Constructs `rem:${userId}:${rule.id}:${periodKey}:${urgency}`.
   - Checks `notification_logs` (and relies on the DB unique constraint `unique (user_id, idempotency_key)`) so the same reminder cannot be delivered twice for the same period and urgency level.
4. **Expired Push Subscription Cleanup ([webpush.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/reminders/webpush.ts)):**
   - Sends VAPID-signed payloads via `web-push` (`sendNotification`).
   - If the push provider responds with HTTP `404` or `410`, returns `expired: true` so the caller deletes that stale row from `push_subscriptions`.

---

## 3. How AWS Amplify Gen 3 Is Used

StreakPilot uses **AWS Amplify Gen 3** (the CLI `aws amplifygen3`, `amplify.jsonc`, `migrations/*.sql`, and `@aws-amplifygen3/*` SDKs — *not* Gen 2 `ampx` / `defineBackend`).

### 3.1 Configuration (`amplify.jsonc` & `next.config.ts`)

- **[amplify.jsonc](file:///c:/Users/neil-/Projects/STREAKPILOT/amplify.jsonc):**
  - `deploy.install`: `npm ci`
  - `deploy.build`: `npx @aws-amplifygen3/adapter-nextjs`
  - `deploy.output_directory`: `.amplify`
  - `backend.auth`: Enables `emailAndPassword` (`minPasswordLength: 8`, `maxPasswordLength: 128`) with `appName: "StreakPilot"`.
- **[next.config.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/next.config.ts):**
  - Configures `turbopack.rules` for `*.css` using `@tailwindcss/turbopack` so Tailwind CSS v4 compiles during `next build` and `adapter-nextjs` packaging.
  - Inlines `AMPLIFY_BACKEND_URL`, `AMPLIFY_BACKEND_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_VAPID_PUBLIC_KEY` for browser bundles (Amplify Gen 3 injects `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` at build time without a `NEXT_PUBLIC_` prefix).
  - Sets security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`) and `Service-Worker-Allowed: /` on `/sw.js`.

### 3.2 SDK Patterns (Browser, Server Route, and Background Worker)

1. **Browser Client ([src/lib/amplify/client.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/amplify/client.ts)):**
   - Calls `createClient(url, key, { auth: { sessionStore: "cookie" } })`.
   - Why `sessionStore: "cookie"`? In deployed Amplify Gen 3 environments, the backend URL is on a separate host from the frontend, so the SDK defaults to `localStorage` (token mode). Setting `sessionStore: "cookie"` keeps the session readable by Next.js server route handlers too.
2. **Server Route Auth ([src/lib/amplify/server.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/amplify/server.ts)):**
   - `getAuthenticatedServerContext()` uses `createServerAuth({ baseUrl: "${url}/auth", publishableKey, cookies: await cookies() })` to verify the caller's session on the server before running privileged actions (e.g., `/api/notifications/test`, `/api/account/delete`).
   - It never trusts a `user_id` sent in a request body.
3. **Background `service_role` Admin & Worker Access ([src/lib/amplify/server.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/amplify/server.ts)):**
   - `createServiceRoleClient()` calls `createClient(url, { awsCredentialsProvider: fromNodeProviderChain() })`, authenticating via AWS SigV4 (using the Amplify deployment's IAM session policy `amplifygen3:Connect`) with no static secret keys.
   - `createAuthAdminClient()` calls `createServerAdmin({ baseUrl: "${url}/auth" })` for server-side user deletion in `/api/account/delete`.
4. **Scheduled Background Reminders ([aws/lambda/reminder-worker.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/aws/lambda/reminder-worker.ts) & `/api/reminders/dispatch`):**
   - Amazon EventBridge Scheduler invokes the Lambda worker on a recurring cadence (e.g., every 15 minutes).
   - The Lambda worker sends `POST /api/reminders/dispatch` with `Authorization: Bearer <REMINDER_WORKER_SECRET>`.
   - `/api/reminders/dispatch` scans active `reminder_preferences` via `service_role`, evaluates due rules, dispatches VAPID Web Push notifications, and writes `notification_logs`.

---

## 4. Database Schema & Row-Level Security

Defined in [migrations/20261215150000_create_streakpilot_schema.sql](file:///c:/Users/neil-/Projects/STREAKPILOT/migrations/20261215150000_create_streakpilot_schema.sql) and seeded via [seed.sql](file:///c:/Users/neil-/Projects/STREAKPILOT/seed.sql).

| Table | Owner / Scope | Purpose |
|---|---|---|
| `public.profiles` | `id = auth.uid()` | Display name, email, IANA timezone, theme, onboarding flag |
| `public.challenge_templates` | Public (`is_public = true`) | Preconfigured templates with `source_url`, `version`, `verification_status` |
| `public.challenge_template_rules` | Public (via template) | Default rule definitions per template |
| `public.user_challenges` | `user_id = auth.uid()` | User's active/paused/completed challenges and timezone |
| `public.achievements` | `user_id = auth.uid()` | Rules attached to a user's challenge (`rule_configuration` JSONB) |
| `public.activity_records` | `user_id = auth.uid()` | Immutable check-in log (`unique (user_id, idempotency_key)`) |
| `public.reminder_preferences` | `user_id = auth.uid()` | Enabled toggle, timezone, quiet hours, advance hours |
| `public.push_subscriptions` | `user_id = auth.uid()` | Multi-device Web Push endpoints & VAPID keys (`unique (user_id, endpoint)`) |
| `public.notification_logs` | `user_id = auth.uid()` (select only) | Delivery audit log (`unique (user_id, idempotency_key)`) |

### Security Rules Enforced
- Every user-owned table references `auth."user"(id) on delete cascade` using `text` IDs.
- Every table has `enable row level security` and explicit `grant` statements (`authenticated` for private tables; `select` to `authenticated, anon` for public templates).
- Policies wrap `auth.uid()` in `(select auth.uid())` for query-plan efficiency.

---

## 5. How to Manage the Application

### 5.1 Environment Variables & Secrets

Required variables (see [.env.example](file:///c:/Users/neil-/Projects/STREAKPILOT/.env.example)):

| Variable | Scope | Where to Set |
|---|---|---|
| `AMPLIFY_BACKEND_URL` | Auto-injected | Managed automatically by Amplify Gen 3 & `local run` |
| `AMPLIFY_BACKEND_PUBLISHABLE_KEY` | Auto-injected | Managed automatically by Amplify Gen 3 & `local run` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Frontend + Server | Generate via `npx web-push generate-vapid-keys`; set as env var |
| `VAPID_PRIVATE_KEY` | **Secret (Server-only)** | `aws amplifygen3 var set VAPID_PRIVATE_KEY --secret -e <env>` |
| `VAPID_SUBJECT` | Server-only | e.g. `mailto:admin@streakpilot.app` |
| `REMINDER_WORKER_SECRET` | **Secret (Server-only)** | Shared bearer token between EventBridge Lambda & `/api/reminders/dispatch` |

To configure variables on an Amplify Gen 3 environment:
```bash
aws amplifygen3 var set NEXT_PUBLIC_VAPID_PUBLIC_KEY "<public-key>" -e preview
aws amplifygen3 var set VAPID_PRIVATE_KEY --secret -e preview
aws amplifygen3 var set REMINDER_WORKER_SECRET --secret -e preview
```

### 5.2 Amplify Gen 3 Operations Cheat Sheet

- **Verify AWS credentials & apps:**
  `aws amplifygen3 app list`
- **Deploy to preview environment:**
  `aws amplifygen3 deploy`
- **Deploy to production (after verifying preview):**
  `aws amplifygen3 deploy -e production`
- **Inspect backend URL & publishable key:**
  `aws amplifygen3 backend info -e preview`
- **Wake a paused free-tier backend:**
  `aws amplifygen3 backend resume -e preview`
- **Run SQL / audit RLS policies on a deployed DB:**
  `aws amplifygen3 db lint -e preview`
  `aws amplifygen3 db query "select count(*) from public.user_challenges" -e preview`
- **Check applied migrations:**
  `aws amplifygen3 migration list -e preview`
- **View runtime & backend access logs:**
  `aws amplifygen3 logs get --log-type access --since 1h -e preview`

### 5.3 Managing Scheduled Reminders (EventBridge + Lambda)

1. Deploy `aws/lambda/reminder-worker.ts` as a Node.js 22+ AWS Lambda function with environment variables `STREAKPILOT_URL` (your live Amplify URL) and `REMINDER_WORKER_SECRET`.
2. Create an **Amazon EventBridge Scheduler** rule (e.g., `rate(15 minutes)`) targeting that Lambda function.
3. Monitor invocations and delivery counts in **Amazon CloudWatch Logs** (`/aws/lambda/<function-name>`).

---

## 6. How to Work in This Codebase

### 6.1 Directory Layout

```text
STREAKPILOT/
├── amplify.jsonc                  # Amplify Gen 3 app, build adapter, and auth config
├── next.config.ts                 # Turbopack CSS loader, env inlining, security/SW headers
├── migrations/                    # Timestamped PostgreSQL 17 SQL migrations + RLS
├── seed.sql                       # Public challenge templates seed data
├── aws/lambda/reminder-worker.ts  # EventBridge -> Lambda trigger for /api/reminders/dispatch
├── public/
│   ├── manifest.webmanifest       # PWA manifest
│   ├── sw.js                      # Service worker (offline shell + Web Push + click routing)
│   └── icons/                     # App icons
├── src/
│   ├── app/                       # Next.js App Router pages & /api/* route handlers
│   ├── components/                # AuthGuard, AppShell, StreakPilotProvider, tests
│   └── lib/
│       ├── amplify/               # client.ts (browser) & server.ts (auth + service_role)
│       ├── data/                  # repository.ts (Data API) & demo.ts (Demo Mode dataset)
│       ├── engine/                # Pure challenge rule engine, Luxon timezone math, prioritizer
│       ├── pwa/                   # pushClient.ts (SW registration & PushManager subscription)
│       └── reminders/             # scheduler.ts (quiet hours/idempotency) & webpush.ts (VAPID)
├── e2e/                           # Playwright end-to-end tests
└── docs/                          # Competition checklist, storyboard, and this guide
```

### 6.2 Local Development Workflows

- **Full-Stack Local Mode (requires Docker Desktop & `aws amplifygen3` CLI):**
  ```bash
  aws amplifygen3 local run        # Starts local Postgres 17, Auth, Data API, Mailpit, and Next.js
  ```
- **Frontend / Demo Mode (no Docker required):**
  ```bash
  npm run dev                      # Open http://localhost:3000 and click "Try Interactive Demo"
  ```

### 6.3 Common Extension Tasks

1. **Adding a Database Change (Amplify Gen 3 Rule):**
   - **Never** edit an already-applied file in `migrations/` (causes `checksum_mismatch`).
   - Create a new timestamped migration:
     `aws amplifygen3 local migration create --description "add_custom_field"`
   - Add `enable row level security`, policies using `(select auth.uid())`, and `grant` statements in the same migration, then run `aws amplifygen3 local migration apply`.
2. **Adding a New Challenge Template:**
   - Add the template definition in [src/lib/engine/templates.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/engine/templates.ts) (with `sourceUrl`, `version`, `verificationStatus`, and `lastVerifiedAt`).
   - If seeding into PostgreSQL, add a corresponding migration or update `seed.sql`.
3. **Adding or Modifying Rule Logic:**
   - Keep all date/streak/priority logic pure inside `src/lib/engine/` (using `luxon` for timezones) so it runs identically in React components, Next.js API routes, and Vitest unit tests.
   - Add unit tests in [src/lib/engine/__tests__/engine.test.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/src/lib/engine/__tests__/engine.test.ts).
4. **Adding a New Protected Page:**
   - Create `src/app/<route>/page.tsx`, wrap the page component with `<AuthGuard><AppShell>...</AppShell></AuthGuard>`, and add its navigation entry to `NAV_ITEMS` in [AppShell.tsx](file:///c:/Users/neil-/Projects/STREAKPILOT/src/components/layout/AppShell.tsx).

### 6.4 Quality Checks Before Committing or Deploying

```bash
npm run lint     # ESLint (React hooks + Next.js rules)
npm test         # Vitest unit & React Testing Library tests
npm run build    # Next.js 16 Turbopack + TypeScript production build
npm run test:e2e # Playwright end-to-end verification (requires built app)
```

> [!IMPORTANT]
> Always keep `turbopack.rules` (`*.css` -> `@tailwindcss/turbopack`) in [next.config.ts](file:///c:/Users/neil-/Projects/STREAKPILOT/next.config.ts) so Tailwind CSS v4 styles compile properly in production builds.
