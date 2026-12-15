# Demo Video Storyboard (< 3 Minutes) & AWS Builder Center Article Outline

## Part 1: Demo Video Storyboard (2:45)

1. **0:00 – 0:25 | The Problem**: Show a student losing a 27-day streak because a challenge reset at 00:00 UTC instead of local midnight. Introduce StreakPilot's tagline.
2. **0:25 – 0:55 | Landing Page & Demo / Sign-Up**: Show the StreakPilot landing page, click **Try Interactive Demo** (or sign up with Amplify Gen 3 Auth), and land on the Main Dashboard.
3. **0:55 – 1:35 | Urgent Actions & One-Click Check-In**: Highlight the 27-day streak at risk, show the deterministic urgency reason ("Resets in X hours UTC"), and click **Mark Complete**. Watch the progress bar and KPI cards update immediately.
4. **1:35 – 2:10 | Challenge Templates, Calendar & Streak Heatmap**: Show the **AWS Builder Center Student Rewards** configurable template (with verification badge and official source link), the weekly Calendar view, and the 12-week Streak Heatmap.
5. **2:10 – 2:45 | PWA Installation & Web Push Notifications**: Show **Notification Settings** (quiet hours, timezone, "Send Test Notification"), install StreakPilot as a standalone PWA, and wrap up with the Amplify Gen 3 architecture.

---

## Part 2: AWS Builder Center Article Outline (500+ Words Target)

**Title:** *Never Lose a Streak Again: Building StreakPilot with AWS Amplify Gen 3 and Web Push*  
**Category:** `#daily-life-enhancement`

1. **Introduction (100 words)**: The real reason students lose learning streaks—timezone boundary confusion and silent deadlines, not lack of motivation.
2. **Designing the Timezone-Aware Challenge Rule Engine (150 words)**: Explain how `luxon` + pure TypeScript rules handle `DAILY_STREAK`, `CONSECUTIVE_WEEKLY`, DST transitions, and immutable `activity_records`.
3. **Full-Stack Backend with AWS Amplify Gen 3 (150 words)**: How `amplify.jsonc`, PostgreSQL 17 migrations with Row-Level Security (`(select auth.uid()) = user_id`), and `@aws-amplifygen3/backend-client-js` power multi-device sync without managing boilerplate servers.
4. **Background Reminders via VAPID Web Push & EventBridge (120 words)**: How the Service Worker (`sw.js`), quiet hours, and idempotency keys ensure reminders arrive reliably without spamming users.
5. **Conclusion & Try It Yourself (80 words)**: Link to the live Amplify URL, GitHub repository, and PWA install instructions.
