# Vercel

Two projects deploy from `main` on every push.

| Project | Root directory | Address |
|---|---|---|
| `drapemind` | `apps/web` | https://drapemind.vercel.app |
| `drapemind-admin` | `apps/admin` | https://drapemind-admin-hectortechlabs-ship-it.vercel.app. Vercel asks for your Vercel sign-in first, then the dashboard asks for a staff sign-in |

Both have `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Those two values are public by design. Never add a Supabase secret key, an AI key or a payment secret to Vercel. Nothing there needs one.

**Your own domain.** Add it to `drapemind` under Settings, Domains. Set `NEXT_PUBLIC_SITE_URL` to it and redeploy. Then change the Site URL and redirect URLs in Supabase, and the `SITE_URL` secret if Stripe is on.

**From scratch.** Import the repository twice, set the root directory for each, and add the two values. Vercel finds Next.js and pnpm by itself.
