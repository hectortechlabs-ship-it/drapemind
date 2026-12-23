# Testing

| What | Command | Needs |
|---|---|---|
| Lint, types, unit and component tests | `pnpm lint && pnpm typecheck && pnpm test` | Nothing |
| Row level security and limits (pgTAP) | `npx supabase test db` | `pnpm db:start` |
| Server functions | `node --test supabase/tests/functions.test.mjs` | Local stack and the values below |
| Web journeys | `pnpm build`, then `pnpm --filter @drapemind/web e2e` | Local stack |
| Staff dashboard | `pnpm --filter @drapemind/admin e2e` | Local stack, `psql`, `SUPABASE_KEY` |
| Phone screens in a browser | See below | Local stack |
| Image worker | `pip install -r requirements-dev.txt && python -m pytest` in `services/image-processing` | Python 3.11+ |

For the server functions, put this in `supabase/functions/.env` before starting the stack. They are made-up values for a stand-in provider that the test starts itself.

```
OPENAI_API_KEY=local-test
OPENAI_BASE_URL=http://host.docker.internal:8099
AI_PROVIDER=openai
CLOUDFLARE_ACCOUNT_ID=local-test
CLOUDFLARE_API_TOKEN=local-test
CLOUDFLARE_BASE_URL=http://host.docker.internal:8098
RAZORPAY_WEBHOOK_SECRET=rzp_test_hook
STRIPE_WEBHOOK_SECRET=whsec_test
CUTOUT_URL=http://host.docker.internal:8099
CUTOUT_TOKEN=cutout-test
```

Phone screens: with `apps/mobile/.env` pointing at the local stack, run `npx expo export -p web --output-dir /tmp/mweb` in `apps/mobile`, serve that folder on port 3100 with every unknown path answered by `index.html`, then `npx playwright test`. This covers the app's code and layout. It does not cover the camera, notifications, the keychain or speed on a real phone.

GitHub runs all of this on every push except the phone screens, where it only checks that both bundles build.
