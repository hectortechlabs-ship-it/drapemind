# Product requirements

**For:** anyone who owns clothes, in India first. **Promise:** answers that start from what the person already owns.

## The questions it answers

What do I wear today? What suits me? What am I missing? Is this worth buying? What do I pack? How do I wear more of what I have?

## Rules that decide arguments

1. A recommendation only uses pieces the person owns. A possible purchase is always labelled as not owned.
2. "You do not need to buy anything" is a normal answer.
3. Scores are product heuristics, shown with their parts. They are never called probabilities.
4. Outfits, purchase scores, gaps, packing and analytics work with no AI service connected.
5. Guesses about fabric, brand or fit are shown as guesses, and the person confirms them.
6. No invented prices, ratings, stock or product links. Retailer links are labelled searches.
7. Colour guidance is about clothes. It never ranks skin or guesses ethnicity.
8. Photos are private by default. Selfies are not stored. The photo used to show outfits stays until its owner deletes it, with every picture made from it.
9. Something that is not connected says so.

## Outfit score

Colour 20, occasion 20, preferences 15, weather 15, style 10, fit 10, rotation 5, feedback 5. Hard limits come first: unavailable, dirty, archived and unsuitable pieces are left out unless the person asks for them. The weights are in `packages/recommendation-engine/src/outfits.ts`.

## Purchase score

Counts new complete outfits (valid outfits with the piece, minus valid outfits without it, each combination once), pieces it goes with, near-duplicates owned, gap filled, colour, style, season, budget and cost per wear.

## Plans

| | Free | Premium ₹199 | Pro ₹399 |
|---|---|---|---|
| Pieces | 50 | 500 | 2,000 |
| Rounds of looks a day | 3 | 40 | 150 |
| Photos recognised a day | 10 | 60 | 150 |
| Messages to Drapa a day | 10 | 60 | 200 |
| Colour readings a month | 1 | 10 | 30 |
| Outfits on your photo a day | 8 | 15 | 25 |

Prices and limits live in the `plans` table and are edited in the staff dashboard. The database and server functions enforce them.
