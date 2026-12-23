# Go live checklist

**Done**

- [x] Live database, storage rules, scheduled jobs, seven functions
- [x] Web app and staff dashboard on Vercel, deploying from `main`
- [x] Checks on every push
- [x] Live site tried: sign-in, samples, outfits, photo upload, packing with a forecast, account deletion

**Needed before anyone signs up**

- [ ] Site URL and redirect URLs in Supabase
- [ ] Your own SMTP provider
- [ ] Your `owner` role
- [ ] A lawyer's read of the privacy and terms pages, and your company name and address on them
- [ ] Decide whether the GitHub repository stays public

**Needed for the features that say "not available yet"**

- [ ] `GEMINI_API_KEY` or `OPENAI_API_KEY`: photo recognition, Drapa, selfie colour reading. Use a paid Gemini key, because Google may use free-tier content to improve its products
- [ ] `FASHN_API_KEY`: try-on
- [ ] Razorpay: keys, a plan each for Premium and Pro, their ids in the staff dashboard, and a webhook to `https://ocffygcguqgbfjfndbgr.supabase.co/functions/v1/billing-webhook` with all `subscription.*` events and `payment.captured`, `payment.failed`
- [ ] Stripe: the same with prices, `SITE_URL`, and the events `customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`
- [ ] `OPEN_METEO_API_KEY`: the free weather service is for non-commercial use
- [ ] One real payment and one cancellation in each provider's test mode

**Before charging money**

- [ ] Paid Supabase plan: backups, no pausing
- [ ] Vercel plan that allows commercial use
- [ ] Spending limits at every AI provider
- [ ] Try the phone app on a mid-range Android phone and an iPhone
- [ ] A restore test from a backup
