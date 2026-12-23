# AI and what it costs

## What uses AI

| Feature | Where it runs | Without a key |
|---|---|---|
| Outfits, purchase score, gaps, packing, analytics | On the device, no AI | Works |
| Cutting out a plain background, reading colours | On the device | Works |
| Cutting out a busy background | Web: a model in the browser, on request. Phone: the image worker | The photo is kept as it is |
| Recognising clothes | Cloudflare Workers AI. Web can also use CLIP in the browser | People fill in the details |
| Care labels, receipts, inspiration photos | Cloudflare Workers AI | Says not available |
| Drapa | Cloudflare Workers AI | Says not on duty |
| Colour from a selfie | Cloudflare Workers AI | People choose their undertone by hand |
| Outfits on your photo | FLUX.2 klein 4B on Cloudflare Workers AI, then face matching in the browser | Says not switched on |

## The free setup

[Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) gives each account 10,000 neurons a day. On the Workers Free plan, calls past that fail and nothing is charged. The allowance returns at 00:00 UTC and is shared by everyone who uses the app. The model is `@cf/google/gemma-4-26b-a4b-it`, which reads photos and calls tools. Its listed rate is 9,091 neurons per million input tokens and 27,273 per million output tokens. Measured on the live app on 23 December 2026: a one-garment photo uses about 14 neurons and a message to Drapa 33 to 87, so a day holds about 700 photos or 150 messages. Cloudflare [does not train on this content](https://developers.cloudflare.com/workers-ai/platform/data-usage/).

1. In the Cloudflare dashboard open Workers AI, then Use REST API ([guide](https://developers.cloudflare.com/workers-ai/get-started/rest-api/)).
2. Create a Workers AI API Token and copy it, and copy the Account ID.
3. In Supabase, under Edge Functions, Secrets, save them as `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

Stay on the Workers Free plan. On Workers Paid, use above the allowance is billed.

## Outfits on a photo

The page sends one reduced photo of the person and up to three pictures of clothes to `@cf/black-forest-labs/flux-2-klein-4b` ([Apache 2.0](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B)). Measured on 23 December 2026: 118 to 123 neurons and about 3 seconds a picture, so the free day holds about 80 pictures for everyone together, less whatever photo recognition and Drapa use. Each person gets 8 a day on Free. A picture is stored for 30 days, so looking at it again uses nothing.

The model redraws faces as somebody similar. `apps/web/lib/pose.ts` finds the face in both pictures in the browser and lays the real one back. Cloudflare's safety filter refuses some harmless photos (one of five test photos, every time). The page then suggests another photo.

## Other providers

OpenAI and Gemini also work with a paid key. Defaults are `gpt-6-luna` and `gemini-3.8-flash`, changed with `OPENAI_MODEL` and `GEMINI_MODEL`. `AI_PROVIDER` lists which services may be used, in order, such as `cloudflare,openai`, which is also the default. Gemini is only used when it is named there. When one fails, the next takes over. Name every service you use on the privacy page. Another provider is one object in `supabase/functions/_shared/providers.ts`.

## How cost is held down

- Outfits never call a model.
- Photos are sent at 1,024 px, once. The same photo again returns the stored answer.
- Every plan has a daily limit, checked on the server, plus 20 requests a minute per person. A failed call is given back.
- Drapa sends the last 24 turns at most, and short tool results.
- Recorded tokens and cost per job are in the staff dashboard, once you set `AI_PRICE_INPUT_PER_M` and `AI_PRICE_OUTPUT_PER_M` from your provider's price page ([Gemini](https://ai.google.dev/gemini-api/docs/pricing)).

## Estimating

Cost per month = people × uses × (input tokens × input price + output tokens × output price) ÷ 1,000,000. Take the token averages from the dashboard after the first few hundred calls. Check the worst case too: a Premium person using all 60 photos and 60 messages every day must cost less than ₹199 a month after payment fees. If not, lower the limits in the dashboard.

Then, in order: try a lighter model for `GEMINI_MODEL` and compare its answers on 50 real photos, lower the image size in `intake.ts`, and set a spending cap at the provider.

## Safety

Text in photos and product descriptions is treated as data, and the system prompt says so. Answers must match a schema and pass Zod before use. The model cannot act: it proposes tools, and none of them deletes, buys or shares. Photos are sent only after consent, which is recorded. OpenAI calls set `store: false`. Do not use a free Gemini key, because Google may use free-tier content to improve its products.

## Image worker

`services/image-processing` is FastAPI with BiRefNet lite (MIT). Build its Dockerfile on any container host with about 4 GB of memory, set `WORKER_TOKEN`, then set `CUTOUT_URL` and `CUTOUT_TOKEN` in Supabase. It keeps nothing. Its tests use a stand-in model, so check the real one on a few photos after the first deploy.
