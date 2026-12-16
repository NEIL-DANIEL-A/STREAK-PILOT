# Demo video script and article draft

Neither has been recorded or published.

## Demo video (under 3 minutes)

| Time | Show | Say |
|---|---|---|
| 0:00 | A streak counter going back to zero | One forgotten evening can cost a 30-day streak. |
| 0:20 | Home page, sign up | StreakPilot tracks all 21 Builder Center badges. |
| 0:40 | First-time check-in | Tell it where you are once. |
| 1:10 | Today, tick two tasks | Each tick counts toward every badge it applies to. |
| 1:40 | Badges page, reward progress | See how close the 7, 14 and 21 badge rewards are. |
| 2:05 | Reset notice | Miss a day and it says so honestly. |
| 2:20 | Reminders page | Push before reset, and an evening email if you have not opened the app. |
| 2:40 | Architecture diagram | Built on AWS Amplify Gen 3. |

Before recording, show only what works on the live site.

## Article draft

**Category:** `#daily-life-enhancement`
**Title:** Never lose a badge streak again: a Builder Center tracker on AWS Amplify Gen 3

AWS Builder Center has 21 badges. Several depend on streaks: visiting or liking something every day, or voting and publishing every week. Reaching 7, 14 and 21 badges earns rewards. The activities are small. Remembering them is the hard part, especially because the day resets at midnight UTC. For me in India that is 5:30 in the morning, not midnight.

I built StreakPilot to solve that one problem. It is an unofficial tracker: it does not log in to Builder Center or read anything from it. You do the activity there, then tick it in StreakPilot.

### Start from where you are

Most people arrive part-way through. The first screen asks for your current streaks, how many articles you have read and which badges you already hold. Tracking starts from those answers instead of zero.

### One list for today

The Today page shows only the next tier of each activity. If you are working toward the 30-day visit streak, you do not also see the 45 and 90-day ones. One tick counts toward every badge that shares the activity.

A streak that is not ticked before reset goes back to 1, and the app says how long the lost streak was. That is deliberately strict: an optimistic tracker is worse than none. Badges you have already earned stay earned.

### Honest about what is known

Builder Center changed its badges, and not every requirement is documented. Each badge in the code records where its rule came from: the official FAQ, community guides, or the badge icon. Two are still unknown, and the app says so.

### How it is built

The front end is Next.js with TypeScript, hosted with AWS Amplify Gen 3. Amplify provides email and password sign-in and a PostgreSQL database with a data API. Every user table has Row-Level Security, so people can only read and change their own rows.

The streak logic is plain TypeScript with no React or database in it. Instead of storing a streak number that can drift, the app stores each check-in and recalculates. The same code runs in the browser, on the server and in unit tests.

### Reminders

A scheduled Lambda function calls a protected endpoint every 15 minutes. It sends Web Push notifications before a reset and stays quiet during your quiet hours. If you have not opened the app at all that day, it sends one email through Amazon SES in the evening. It takes the address from your sign-in account, records each send so the same reminder cannot go twice, and includes a link to turn the email off.

### What I learned

The reset time matters more than the reminder. A message at 8 PM local time is useless to someone whose day ended at 7 PM, so the app sends earlier when the reset or quiet hours would come first. And showing less helped: the first version had challenges, calendars and heatmaps. This one has four pages, and the only question it asks each day is whether you did the thing.
