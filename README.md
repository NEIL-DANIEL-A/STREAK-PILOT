# StreakPilot

**Never lose an achievement because you forgot to complete a small activity.**

StreakPilot is a full-stack Progressive Web Application (PWA) built with Next.js App Router, TypeScript, Tailwind CSS, and **AWS Amplify Gen 3** (managed PostgreSQL 17, Authentication, Row-Level Security, Data API) with VAPID Web Push reminders.

---

## The Problem

Students and developers participating in recurring programmes—such as **AWS Builder Center Student Rewards**, **100 Days of Code**, or **AWS Certification sprints**—rarely fail because they misunderstand the tasks. They fail because they forget a daily login before a UTC reset, miss a weekly poll, or lose track of cumulative milestones across multiple badges.

Normal to-do lists do not understand IANA timezone reset boundaries, consecutive-week rules, or streak-at-risk urgency.

## Key Features

- **Timezone-Aware Challenge Rule Engine (`src/lib/engine/`)**: Supports 7 extensible rule types (`DAILY_STREAK`, `WEEKLY_STREAK`, `CONSECUTIVE_WEEKLY`, `CUMULATIVE_COUNT`, `ONE_TIME`, `MILESTONE`, `FLEXIBLE_RECURRING`) using `luxon` for exact IANA timezone, DST, leap-year, and weekly reset calculations.
- **Deterministic Task Prioritization**: Ranks tasks by deadline proximity, active streak at risk, and milestone distance with transparent human-readable explanations.
- **Data-Driven Templates**: Includes a configurable **AWS Builder Center Student Rewards** template (with source URL, version, and user-verification markers) alongside **100 Days of Code** and **AWS Certification 30-Day Sprint**.
- **Smart Reminder Engine & Web Push (`src/lib/reminders/`, `public/sw.js`)**: Service Worker + VAPID Web Push notifications deliverable even when the browser is closed, with quiet hours and idempotency keys to prevent duplicate notifications.
- **Interactive Demo Mode**: Try the full dashboard with fictional sample data (27-day streak, pending weekly poll, cumulative reading milestone) isolated from real user accounts.
- **Row-Level Security (RLS)**: PostgreSQL 17 schema (`migrations/`) enforces `(select auth.uid()) = user_id` on all private tables.

## Architecture

```mermaid
flowchart LR
  User["Desktop / Mobile PWA"] --> Next["Next.js App Router (Amplify Gen 3 Hosting)"]
  User --> SW["Service Worker (sw.js)"]
  Next --> Auth["Amplify Gen 3 Auth (/auth)"]
  Next --> Data["Amplify Gen 3 Data API (/rest + PostgreSQL 17 RLS)"]
  Next --> API["Next.js Route Handlers (/api/*)"]
  EB["Amazon EventBridge Scheduler"] --> Lambda["AWS Lambda Reminder Worker"]
  Lambda --> API
  API --> Push["Web Push (VAPID)"]
  Push --> SW
```

## AWS Services Used

- **AWS Amplify Gen 3**: Full-stack hosting (`@aws-amplifygen3/adapter-nextjs`), managed Authentication, PostgreSQL 17 database, and PostgREST-compatible Data API.
- **Amazon EventBridge Scheduler + AWS Lambda** (`aws/lambda/reminder-worker.ts`): Scheduled background reminder dispatch (optional; triggers `/api/reminders/dispatch`).
- **Amazon CloudWatch**: Operational logs for Amplify hosting and Lambda worker.

## Local Development

### Prerequisites
- Node.js 22.12+ (tested on v24.12.0)
- npm 10+
- Docker Desktop (for `aws amplifygen3 local run`)
- Latest AWS CLI v2 with `aws amplifygen3` support

### Setup

```bash
npm install
cp .env.example .env.local
# Generate VAPID keys for Web Push:
npx web-push generate-vapid-keys
```

Start the local Amplify Gen 3 stack (PostgreSQL 17, Auth, Data API, Mailpit, and Next.js dev server):

```bash
aws amplifygen3 local run
```

Or run the frontend in Demo Mode without Docker:

```bash
npm run dev
```

## Testing

```bash
# Unit & React component tests (Vitest + React Testing Library)
npm test

# Production build & TypeScript check
npm run build

# End-to-end tests (Playwright)
npm run test:e2e
```

## Deployment (AWS Amplify Gen 3)

1. Verify credentials: `aws amplifygen3 app list`
2. Create app (first time): `aws amplifygen3 create --name streakpilot`
3. Deploy to preview: `aws amplifygen3 deploy`
4. Set backend/push secrets (`VAPID_PRIVATE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `REMINDER_WORKER_SECRET`) via `aws amplifygen3 var set`
5. Promote or deploy to production (after approval): `aws amplifygen3 deploy -e production`

## Cost Estimate

- **AWS Amplify Basic Plan**: Free tier for hosting & Amplify Gen 3 preview/development within free limits.
- **EventBridge Scheduler + AWS Lambda**: Free tier covers 14M EventBridge invocations/month and 1M Lambda requests/month (well within a 15-minute reminder schedule).
- **Web Push (VAPID)**: Free (uses browser push services directly).

## PWA Installation

- **Desktop Chrome / Edge**: Click the **Install App** button in the sidebar/navbar or the address bar install icon.
- **Android Chrome**: Tap **Add to Home screen** or **Install app** from the browser menu.
- **iOS Safari**: Tap **Share → Add to Home Screen**, then open StreakPilot from the Home Screen to enable Web Push notifications.

## Security Notes

- Never commit `.env*`, `.secrets/`, or `amplify.local.json`.
- VAPID private keys and `REMINDER_WORKER_SECRET` are server-side only.
- All user tables enforce PostgreSQL Row-Level Security (`(select auth.uid()) = user_id`).

## License

MIT License — see [LICENSE](LICENSE).
