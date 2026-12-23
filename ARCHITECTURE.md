# Architecture

```mermaid
flowchart LR
  web[Web app, Next.js on Vercel] --> sb
  mobile[Phone app, Expo] --> sb
  admin[Staff dashboard, Next.js on Vercel] --> sb
  subgraph sb[Supabase]
    auth[Auth]
    db[(Postgres and row level security)]
    store[Private storage]
    fn[Edge functions]
    cron[Scheduled jobs]
  end
  cron --> fn
  fn --> ai[Cloudflare Workers AI, or OpenAI or Gemini]
  fn --> wx[Open-Meteo]
  fn --> tryon[FLUX.2 klein on Cloudflare]
  fn --> pay[Razorpay and Stripe]
  fn --> worker[Image worker, optional]
  pay -- signed webhook --> fn
```

## Decisions

**The database is the gate.** Clients talk to Postgres directly with the public key and the person's session. Row level security decides what each person can read and change. Hiding a button is never the protection.

**Styling runs on the device.** `packages/recommendation-engine` is pure TypeScript shared by web and phone. It is fast, free, testable and works without a signal. Candidates are narrowed per slot before combining, so a large wardrobe is not multiplied out.

**AI is an addition.** It reads photos and holds the conversation. Drapa's model can only ask for tools. The signed-in app runs them on the person's own data, so the stylist can never reach further than the person. It has no tool that deletes, buys or shares.

**Secrets stay in edge functions.** Provider keys are Supabase secrets. Functions check the session, the feature switch, consent, the plan limit and the size of the request, in that order of cost. A failed AI call gives the use back.

**Functions verify sessions themselves.** `verify_jwt` is off because webhooks and scheduled jobs have no session. `requireUser` in `_shared/core.ts` checks each caller with Supabase Auth. The webhook checks signatures. Maintenance checks a secret generated inside the database.

**Photos.** The browser or phone resizes and redraws each photo, which drops location data, cuts out plain backgrounds, reads colours, then uploads to a private folder named after the person. Reading needs a signed link that expires.

## Shared packages

| Package | Holds |
|---|---|
| `recommendation-engine` | Outfits, purchase score, gaps, packing, analytics, colour and cut-out maths |
| `api-client` | Every database and function call, React Query hooks, Drapa's tools |
| `validation` | Zod schemas for forms and for what AI returns |
| `ai` | Turning AI output into drafts, on-device label sets |
| `database` | Types generated from the schema |
| `design-tokens` | Colours and the garment drawings |
| `shared-types`, `utilities` | Common types; dates, money and translations |

State: React Query for server data, Zustand for interface choices only. The phone keeps an encrypted session, a copy of the wardrobe for offline use, and a queue of pieces added without a signal.
