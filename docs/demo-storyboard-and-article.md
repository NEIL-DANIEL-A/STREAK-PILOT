# Demo Video Storyboard (< 3 Minutes) & Draft AWS Builder Center Article

---

## Part 1: Demo Video Storyboard (2:45)

1. **0:00 – 0:25 | The Problem**
   - Visual: Student checking a calendar at 11:50 PM local time, realizing a UTC-based challenge already reset.
   - Voiceover: Explain why normal to-do apps fail recurring programmes like AWS Builder Center Student Rewards—timezone boundaries and silent streak loss.
2. **0:25 – 0:55 | Landing Page & Demo / Sign-Up**
   - Visual: StreakPilot landing page -> click **Try Interactive Demo** (or sign up on `/auth`).
   - Voiceover: Introduce StreakPilot's tagline (*"Never lose an achievement to a forgotten task"*) and multi-device sync via AWS Amplify Gen 3.
3. **0:55 – 1:35 | Urgent Actions & One-Click Check-In**
   - Visual: Main Dashboard showing the 27-day streak at risk, deterministic urgency explanation, and clicking **Mark Complete** on *Daily Builder Center Login*.
   - Voiceover: Show real-time progress bar updates and transparent rule-based prioritization.
4. **1:35 – 2:10 | Challenge Templates, Calendar & Streak Heatmap**
   - Visual: Open `/challenges` (show **AWS Builder Center Student Rewards** with `Verify Rules` badge and official source URL), `/calendar` weekly reset view, and `/streaks` 12-week heatmap.
5. **2:10 – 2:45 | PWA Installation & Web Push Notifications**
   - Visual: Open `/notifications` (quiet hours, timezone, **Send Test Notification**), install PWA, and show the Amplify Gen 3 architecture slide.

---

## Part 2: Draft AWS Builder Center Article (Ready for Review — Not Published)

**Category:** `#daily-life-enhancement`  
**Title:** *Never Lose a Streak Again: Building StreakPilot with AWS Amplify Gen 3 and Web Push*

If you have ever participated in a multi-week learning challenge, coding sprint, or community rewards programme like **AWS Builder Center Student Rewards**, you already know the hardest part is not understanding the tasks. Remembering to complete a small daily login, article like, or weekly featured poll before a strict reset boundary is what breaks streaks.

When a programme resets at **00:00 UTC**, midnight in New York, London, or Bengaluru (`Asia/Kolkata`, UTC+05:30) happens at completely different hours. Standard to-do lists treat every task as a flat checklist with no concept of IANA reset boundaries, consecutive-week rules, or whether a 27-day streak is genuinely at risk.

I built **StreakPilot**—an open-source Progressive Web Application powered by **AWS Amplify Gen 3**—to solve that exact problem.

### 1. Separating Pure Challenge Rules from the UI

The heart of StreakPilot is a pure, timezone-aware TypeScript rule engine (`src/lib/engine/`). Instead of storing a single fragile `streak_count` integer in the database, StreakPilot records immutable completion events (`activity_records`) with UTC timestamps and recalculates streaks deterministically using **Luxon** in each challenge's configured IANA timezone.

The engine handles seven extensible rule types—including `DAILY_STREAK`, `WEEKLY_STREAK`, `CONSECUTIVE_WEEKLY`, `CUMULATIVE_COUNT`, `ONE_TIME`, `MILESTONE`, and `FLEXIBLE_RECURRING`—alongside edge cases like Daylight Saving Time (23-hour and 25-hour days), leap years, and duplicate check-ins.

On top of rule evaluation, a deterministic prioritization engine scores incomplete activities based on deadline proximity, whether an active streak is genuinely at risk, weekly reset timing, and milestone distance—always displaying a clear, human-readable explanation instead of opaque scores.

### 2. Full-Stack Backend with AWS Amplify Gen 3

StreakPilot uses **AWS Amplify Gen 3** (`amplify.jsonc` and `@aws-amplifygen3/adapter-nextjs`) to unify Next.js App Router hosting, authentication, and a managed PostgreSQL 17 database with a PostgREST-compatible Data API.

Every table is defined in timestamped SQL migrations (`migrations/`) with **Row-Level Security (RLS)** enabled by default. Policies verify `(select auth.uid()) = user_id`, ensuring users can only read and modify their own challenges, activity logs, reminder preferences, and push subscriptions—while public challenge templates remain cleanly shareable and user-verifiable without hardcoding unverified external reward criteria.

### 3. Background Reminders Even When the Browser Is Closed

Reminders only work if they arrive when the app is closed. StreakPilot registers a Service Worker (`public/sw.js`) and stores multi-device **VAPID Web Push** subscriptions in PostgreSQL.

On the backend, an **Amazon EventBridge Scheduler** rule invokes a lightweight **AWS Lambda** worker (`aws/lambda/reminder-worker.ts`) every 15 minutes, triggering `/api/reminders/dispatch` via a shared worker secret. The dispatcher uses an Amplify `service_role` client signed via AWS SigV4, respects each user's configured quiet hours in their local timezone, prevents duplicate alerts with unique `idempotency_key` constraints in `notification_logs`, and automatically deletes expired `404`/`410` push endpoints.

### 4. Try It or Build on It

StreakPilot includes an isolated **Interactive Demo Mode** (complete with a 27-day streak, pending weekly poll, and cumulative reading tracker) so anyone can explore the dashboard immediately, as well as full PWA installability across desktop Chrome/Edge, Android, and iOS Home Screen.

By combining Amplify Gen 3's managed PostgreSQL and authentication with a deterministic timezone-aware rule engine and VAPID Web Push, StreakPilot helps learners focus on building skills—without losing weeks of progress to a forgotten click.
