# Architecture and operations

## Overview

```mermaid
flowchart LR
  Browser["Browser / installed PWA"] --> Next["Next.js on Amplify Gen 3"]
  Browser --> Auth["Amplify auth"]
  Browser --> Data["Data API + PostgreSQL (RLS)"]
  Scheduler["EventBridge Scheduler"] --> Lambda["Lambda worker"] --> Dispatch["/api/reminders/dispatch"]
  Dispatch --> Data
  Dispatch --> Push["Web Push"] --> Browser
  Dispatch --> Mail["Gmail SMTP email"]
```

[`StreakPilotProvider`](../src/components/providers/StreakPilotProvider.tsx) reads and writes through the Data API.

## Badge tracking

| File | Role |
|---|---|
| [`engine/badges.ts`](../src/lib/engine/badges.ts) | The 21 badges, check-in answers, shared check-ins, broken streaks, reward estimates |
| [`engine/evaluator.ts`](../src/lib/engine/evaluator.ts) | Streaks and progress, recalculated from stored check-ins |
| [`engine/completion.ts`](../src/lib/engine/completion.ts) | One check-in per day or week; how rules are saved |
| [`engine/timezone.ts`](../src/lib/engine/timezone.ts) | Day and week windows |

- **One check-in, many badges.** Badges with the same activity share check-ins: one visit counts for the 7, 30, 45 and 90-day badges.
- **Starting progress.** The first-time check-in stores a `baseline` (count and date) on each rule, which is expanded into synthetic check-ins when evaluating.
- **Next tier only.** `activeTierRules` picks the lowest unearned tier of each activity for *Today* and reminders.
- **Missed ticks.** A streak counts back from today, or from yesterday while today is still open. A gap restarts it.
- **Earned stays earned.** `earnedAt` keeps a badge after its streak breaks.
- **Clock.** Days run midnight to midnight UTC; weeks start Monday.

To change a badge, edit `badges.ts`, set its `confidence` honestly, and add it to `BADGE_GROUPS` in [`BadgeGroupCard.tsx`](../src/components/badges/BadgeGroupCard.tsx). A test fails if a badge has no input. Rules already saved for a user are not rewritten.

## Reminders

**Web Push** ([`scheduler.ts`](../src/lib/reminders/scheduler.ts)): one reminder per unticked daily or weekly task at each time the user adds, every day. With no times added, one notification at noon lists everything unticked. Times are in the user's saved timezone. The test button reaches only the device it is pressed on. Idempotency keys stop repeats, a failed send is tried again on the next run, and expired subscriptions are deleted.

**Evening email** (switched off for now; [`email.ts`](../src/lib/reminders/email.ts) is kept): at most one a day, only when all of these hold:

- the user has not opened the app since the UTC day began (`profiles.last_seen_at`);
- a daily task is unticked, or a weekly one on its last day;
- it is past the chosen evening hour (default 8 PM), or earlier if the reset comes first;
- the user has not turned the email off.

The address comes from the sign-up account, not from the editable profile, and only verified addresses get mail. Sign-up requires email verification, which Amplify sends itself.

## Database

Migrations are in [`migrations/`](../migrations). Run them in order and never edit an applied one.

| Table | Holds |
|---|---|
| `profiles` | Name, email, timezone, `last_seen_at` |
| `challenge_templates` | The built-in badge template |
| `user_challenges` | The user's badge tracker |
| `achievements` | One row per badge; settings in `rule_configuration` |
| `activity_records` | Check-ins |
| `reminder_preferences` | Push and email settings |
| `push_subscriptions` | Devices |
| `notification_logs` | What was sent |

User tables enforce Row-Level Security on `auth.uid()`. The dispatcher uses a `service_role` client signed with AWS credentials.

## Environment variables

| Variable | Scope | Notes |
|---|---|---|
| `AMPLIFY_BACKEND_URL`, `AMPLIFY_BACKEND_PUBLISHABLE_KEY` | Set by Amplify | |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public | Built into the app, so changing it needs a redeploy |
| `VAPID_PRIVATE_KEY` | Secret | |
| `VAPID_SUBJECT` | Server | A `mailto:` contact |
| `GMAIL_USER` | Server | The sending Gmail address |
| `GMAIL_APP_PASSWORD` | Secret | A Google app password, not the account password |
| `REMINDER_WORKER_SECRET` | Secret | Shared with the Lambda worker |
| `STREAKPILOT_URL` | Server, Lambda | Public address, used by the worker and in email links |

## Deploying

These steps create AWS resources that can cost money. They have not all been run for this version.

1. Deploy: `aws amplifygen3 deploy` (preview), then `aws amplifygen3 deploy -e production`.
2. Check the migrations applied: `aws amplifygen3 migration list -e <env>`.
3. Set variables, for example `aws amplifygen3 var set VAPID_PRIVATE_KEY --secret -e <env>`, then redeploy.
4. Create a Gmail account for the app, turn on 2-Step Verification, create an app password, and set `GMAIL_USER` and `GMAIL_APP_PASSWORD`. Gmail limits daily sending, so move to a mail service with your own domain if the app grows.
5. Deploy [`aws/lambda/reminder-worker.ts`](../aws/lambda/reminder-worker.ts) (Node.js 22+) with `STREAKPILOT_URL` and `REMINDER_WORKER_SECRET`, and schedule it with EventBridge every 15 minutes.
   Without AWS, the workflow [`.github/workflows/reminders.yml`](../.github/workflows/reminders.yml) does the same every 15 minutes: add the repository secrets `STREAKPILOT_URL` and `REMINDER_WORKER_SECRET`, and set the same `REMINDER_WORKER_SECRET` in the app's environment.
6. Open `/api/health` and confirm `backendConfigured`, `vapidConfigured`, `emailConfigured` and `workerSecretConfigured` are all `true`.

## Code layout

```text
src/app/            Home, auth, four app pages, API routes
src/components/     Auth guard, app shell, badge components, provider
src/lib/engine/     Badge and streak logic (pure TypeScript)
src/lib/reminders/  Push scheduling, email, delivery
src/lib/data/       Data API reads
migrations/         SQL
aws/lambda/         Scheduled worker
e2e/                Playwright tests
```
