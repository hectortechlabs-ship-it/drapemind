# AI and what it costs

## What uses AI

| Feature | Where it runs | Without a key |
|---|---|---|
| Outfits, purchase score, gaps, packing, analytics | On the device, no AI | Works |
| Cutting out a plain background, reading colours | On the device | Works |
| Cutting out a busy background | Web: a model in the browser, on request. Phone: the image worker | The photo is kept as it is |
| Recognising clothes | Gemini or OpenAI. Web can also use CLIP in the browser | People fill in the details |
| Care labels, receipts, inspiration photos | Gemini or OpenAI | Says not available |
| Drapa | Gemini or OpenAI | Says not on duty |
| Colour from a selfie | Gemini or OpenAI | People choose their undertone by hand |
| Try-on | FASHN | Says not available |

Defaults are `gemini-3.8-flash` and `gpt-6-luna`, changed with `GEMINI_MODEL` and `OPENAI_MODEL`. With both keys, one takes over when the other fails. Another provider is one object in `supabase/functions/_shared/providers.ts`.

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

Text in photos and product descriptions is treated as data, and the system prompt says so. Answers must match a schema and pass Zod before use. The model cannot act: it proposes tools, and none of them deletes, buys or shares. Photos are sent only after consent, which is recorded. OpenAI calls set `store: false`. Use a paid Gemini key, because Google may use free-tier content to improve its products.

## Image worker

`services/image-processing` is FastAPI with BiRefNet lite (MIT). Build its Dockerfile on any container host with about 4 GB of memory, set `WORKER_TOKEN`, then set `CUTOUT_URL` and `CUTOUT_TOKEN` in Supabase. It keeps nothing. Its tests use a stand-in model, so check the real one on a few photos after the first deploy.
