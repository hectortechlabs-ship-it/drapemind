# What works and what does not

Checked on 23 December 2026. **Works** means built and tested. **Needs a key** means the code is there, tested against a stand-in, and has never spoken to the real service.

| Area | State | Notes |
|---|---|---|
| Email sign-in, reset, deletion, data export | Works | Live site tried with an account confirmed by hand. The confirmation email itself was not |
| Google, Apple, phone sign-in | Needs a key | Buttons appear once each is switched on |
| Onboarding | Works | One screen and no questions on the web. The swipe quiz is optional, under Style DNA. The phone app still asks |
| Style and favourite colours read from the clothes | Works | Needs five pieces of your own. Anything you choose yourself comes first |
| Wardrobe: photos, many at once, by hand, search, collections, bulk edit | Works | Large bulk edit and collections are on the web |
| Cutting out plain backgrounds, colours | Works | |
| Cutting out busy backgrounds | Partly | Browser model and image worker are built. Neither was run with its real model |
| Recognition, receipts, care labels, inspiration photos | Works | Free Cloudflare allowance, shared by everyone. Tried live on a few photos. Receipts, care labels and inspiration are web only |
| Outfits, locks, swaps, rescue, five looks, capsule, moods | Works | Rescue and capsule are on the web |
| Before you buy, compare four, wishlist | Works | Compare is on the web |
| Gaps, planner, "you do not need anything" | Works | Retailer links are labelled searches |
| Colour guide by hand | Works | |
| Colour from a selfie | Works | Tried live on one photo |
| Drapa, with voice input on the web | Works | Tried live in English. Voice was not |
| Outfits on your photo | Works on the free Cloudflare allowance | On the website |
| Weather | Works | Live. A commercial key is required before launch |
| Calendar, events, repeat warnings, drag to plan | Works | Dragging is on the web |
| Packing | Works | |
| Laundry and care | Works | |
| Analytics, wardrobe health, Style DNA, decluttering | Works | The full set is on the web |
| Challenges, shared styling, fitting room | Works | Web only. The phone links to them |
| Offline wardrobe, pieces added without a signal | Works | Phone. Offline adding was not tested on a device |
| Morning notification | Partly | In-app note works. Push needs an Expo project and a real phone |
| Razorpay and Stripe | Needs a key | Signatures and repeats tested. No real payment made |
| Paid features by plan | Partly | Limits are enforced. The feature lists per plan are shown but do not lock anything, so Free includes calendar and packing |
| Staff dashboard | Works | Provider status and refunds are in the providers' own dashboards |
| Dark mode, reduced motion | Partly | Built, checked by eye only on some pages |
| Hindi and Gujarati | Partly | Menus, headings and main buttons. Longer guidance is English. Not read by a native speaker |

## Not built

- In-app purchases on Android and iOS
- Adding a piece from a product link. Use a screenshot
- Live shop products and prices. This needs agreements with the shops
- Calendar sync or export
- Outfits by time of day or indoors and outdoors, and a "change colour" button on a look
- Alerts when the forecast changes a planned look
- Working offline in the browser. It can be installed, but it needs a connection
- Fashion photography and magnetic buttons on the landing page. Garments are drawings
- React Native Testing Library and Maestro tests

## Never checked

Real phones, a slow Android phone, a screen reader session, heavy traffic, AI answers on more than a handful of photos.
