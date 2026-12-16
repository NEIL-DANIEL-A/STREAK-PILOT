# StreakPilot

**Earn all 21 AWS Builder Center badges without losing a streak to a forgotten tick.**

StreakPilot is an unofficial badge tracker: a Progressive Web App built with Next.js (App Router), TypeScript, Tailwind CSS and AWS Amplify Gen 3. It does not connect to AWS Builder Center. You do the activity there and tick it here.

## How it works

1. **Check in once.** On first use it asks for your current streaks, totals and the badges you already hold.
2. **Tick each day.** *Today* lists only the next badge tier for each activity.
3. **Miss one, start over.** A daily or weekly streak that is not ticked before reset goes back to 1. Earned badges and running totals stay.
4. **Get reminded.** Web Push before a reset, and an evening email if you have not opened the app that day.

Streaks run on UTC, as Builder Center's do.

## Pages

| Page | What it does |
|---|---|
| Today (`/dashboard`) | One-tap checklist, reset notices, progress to the 7, 14 and 21 badge rewards |
| Badges (`/badges`) | First-time check-in; a number box, quick add and earned marker for every badge |
| Reminders (`/notifications`) | Evening email, push notifications, quiet hours |
| Settings (`/settings`) | Theme, install, log out, delete account |

Demo mode (**Try the demo** on the home page) uses sample data held in memory.

## Badge rules are partly unconfirmed

Requirements come from the [official FAQ](https://builder.aws.com/faq#badges), community guides and the badge icons, and each entry in [`src/lib/engine/badges.ts`](src/lib/engine/badges.ts) records which. Two badges (the single and double checkmark) have unknown requirements. Always confirm badges and rewards on Builder Center.

## Status

| Part | State |
|---|---|
| Tracking, demo mode, tests | Working locally |
| Signed-in saving of the check-in | Not yet tested against a deployed backend |
| Web Push on the live site | Needs VAPID keys set and a redeploy |
| Evening email | Written and unit tested; needs Amazon SES, migrations and a schedule |

## Local development

Requires Node.js 22.12+ and npm 10+. The full stack also needs Docker Desktop and the AWS CLI with `aws amplifygen3`.

```bash
npm install
cp .env.example .env.local
npx web-push generate-vapid-keys   # put the keys in .env.local
npm run dev                        # demo mode only, no backend
aws amplifygen3 local run          # full stack: Postgres, auth, data API
```

## Checks

```bash
npm run lint
npm test
npm run build
npm run test:e2e   # needs the build
```

## Deploying

See the [guide](docs/ARCHITECTURE_AND_GUIDE.md#deploying). Deploying creates AWS resources that can cost money.

## Documentation

- [Architecture and operations](docs/ARCHITECTURE_AND_GUIDE.md)
- [API](docs/api.md)
- [Installing the app](docs/pwa-install.md)
- [Design](DESIGN.md)
- [Competition checklist](docs/competition-evidence.md) and [demo script with article draft](docs/demo-storyboard-and-article.md)

## Security

Never commit `.env*`. The VAPID private key and `REMINDER_WORKER_SECRET` are server-only. Every user table uses PostgreSQL Row-Level Security.

## License

MIT. See [LICENSE](LICENSE).
