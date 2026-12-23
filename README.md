# DrapeMind AI

Own less. Style more. Shop smarter.

A private wardrobe that dresses people from the clothes they already own, and scores a purchase against that wardrobe before they pay.

| Part | Where | What it is |
|---|---|---|
| Web app | `apps/web` | Next.js. Public site and the complete signed-in app. Live at https://drapemind.vercel.app |
| Phone app | `apps/mobile` | Expo and React Native, for Android and iOS |
| Staff dashboard | `apps/admin` | Next.js. Roles, totals, support, plans, switches. No access to photos |
| Database | `supabase/migrations` | 54 tables, row level security, private storage, scheduled jobs |
| Server functions | `supabase/functions` | AI, weather, try-on, billing, webhooks, account, maintenance |
| Styling engine | `packages/recommendation-engine` | Outfits, purchase score, gaps, packing, analytics. Plain TypeScript, no AI call needed |
| Image worker | `services/image-processing` | Optional FastAPI service that cuts clothes out of busy photos |

## Run it on your computer

You need Node 22.13 or newer, pnpm 10 and Docker.

```bash
pnpm install
pnpm db:start                                   # prints the local URL and publishable key
cp apps/web/.env.example apps/web/.env.local    # paste those two values
pnpm dev                                        # http://localhost:3000
```

To use the live database instead, put the live project's URL and publishable key in `apps/web/.env.local` and skip `pnpm db:start`.

Phone app: copy `apps/mobile/.env.example` to `apps/mobile/.env`, fill it in, then `cd apps/mobile && npx expo run:android` (or `run:ios` on a Mac). It uses native modules, so Expo Go is not enough. Staff dashboard: `pnpm --filter @drapemind/admin dev`, on port 3200.

New accounts can load a sample wardrobe during onboarding or from Settings. Samples are labelled and can be removed in one tap. `/demo` shows the product without an account.

## Read next

- [What works and what does not](docs/feature-checklist.md)
- [Go live checklist](docs/deployment/production-checklist.md), [Supabase](docs/deployment/supabase.md), [Vercel](docs/deployment/vercel.md), [Android](docs/deployment/android.md), [iOS](docs/deployment/ios.md)
- [Architecture](ARCHITECTURE.md), [database](DATABASE_DESIGN.md), [design](DESIGN_SYSTEM.md), [API](docs/api/README.md), [AI and its cost](docs/ai/README.md), [testing](docs/testing.md)
- [Progress and next step](PROGRESS.md), [tasks](TASKS.md)
