# Progress

Last updated 23 December 2026.

**State.** The web app is live at https://drapemind.vercel.app on the live database. The phone app is written and bundles for Android and iOS, and has not run on a phone. Photo recognition, selfie colours and Drapa run on the free Cloudflare plan and answered correctly in a small live test: three garment photos, one selfie and five questions. Payments have not been tried with a real key. Outfits on a person's own photo were tried with five public sample photos: four worked, one was refused by the picture service.

**Last results**

| Check | Result |
|---|---|
| Unit and component tests | 50 passed |
| AI format and place search tests | 7 passed |
| Database security tests | 29 passed |
| Server function tests | 9 passed |
| Web journeys | 13 passed |
| Staff dashboard journeys | 3 passed |
| Phone screens in a browser | 3 passed |
| Image worker | 15 passed |

**Known issues**

- The free AI allowance is shared by everyone. See [docs/ai/README.md](docs/ai/README.md) for how far it goes.
- On one live try, "Wear today" kept spinning. It worked on the next three. Every request now has a time limit, so a lost one ends with a message instead.
- Live functions import this repository at a fixed commit. See [docs/deployment/supabase.md](docs/deployment/supabase.md) before making the repository private.

**Keys still needed:** see [.env.example](.env.example).

**Next step:** the owner list in [TASKS.md](TASKS.md), then a first Android build.
