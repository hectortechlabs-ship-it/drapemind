# API

Clients use Supabase directly. Tables are read and written through `packages/api-client`, and row level security decides the result. The typed list of tables is `packages/database/src/types.ts`.

## Edge functions

`POST /functions/v1/{name}` with the public key as `apikey` and the person's session as `Authorization: Bearer`. Errors are `{ "error": { "code", "message" } }`, with a message fit to show.

| Function | Body | Answer |
|---|---|---|
| `ai` | `{action:"status"}` | `{providers, cutout}` |
| | `{action:"wardrobe"\|"candidate"\|"inspiration"\|"receipt"\|"care_label"\|"colour", images:[{mime,data}]}` | JSON for that photo. Needs consent |
| | `{action:"cutout", images:[{mime,data}]}` | `{mime, data}`. Needs the image worker and consent |
| | `{action:"stylist", turns, context, language}` | `{text, toolCalls}` |
| `weather` | `{city}` or `{latitude, longitude}` | Current weather and daily forecast, cached |
| `try-on` | `{action:"status"\|"create"\|"forget", ...}` | The finished picture. Needs consent. `forget` deletes the photo and all pictures |
| `billing` | `{action:"status"\|"checkout"\|"cancel", plan, provider}` | Checkout details |
| `account` | `{action:"delete", confirm:"DELETE"}` | Removes photos, rows and the sign-in |
| `billing-webhook` | Sent by Razorpay or Stripe | Signature checked, each event applied once |
| `maintenance` | Sent by the hourly job | Secret checked |

Codes: `UNAUTHENTICATED` 401, `LIMIT_REACHED` 402, `CONSENT_REQUIRED` 403, `TOO_LARGE` 413, `SLOW_DOWN` 429, `NOT_CONFIGURED` 503, `PROVIDER_ERROR` 502.

## Database functions

| Function | Does |
|---|---|
| `my_entitlements()` | Plan, limits and use so far |
| `consume_usage(metric)` | Counts a round of looks, refuses past the limit |
| `log_wear(item_ids, worn, outfit, event)` | Records wears once per piece and day |
| `confirm_purchase(candidate)` | Turns a checked purchase into an owned piece |
| `match_items(query_embedding, min_similarity, match_count)` | Look-alikes among your own pieces |
| `accept_invitation(invite_token)`, `shared_view(wardrobe, outfit)` | Sharing |
| `export_my_data()` | Everything held about you |
| `admin_*` | Staff only, by role |

## Image worker

`POST /v1/cutout` with the photo as the body and `Authorization: Bearer WORKER_TOKEN`. `GET /health` says whether the model is loaded. Only the `ai` function calls it.
