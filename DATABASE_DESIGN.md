# Database design

Four migrations: `schema`, `security`, `storage_jobs_catalog`, `maintenance_timeout`. 54 tables, all with row level security.

## Rules

- Every personal table has `owner_id`, a foreign key to `profiles`, and policies that compare it with the signed-in person. Links to another row are checked too, so a person cannot attach their record to someone else's piece.
- Deleting an account removes its rows by cascade. Payment records stay, without the person.
- Colours, photos, tags and embeddings are separate tables, one row each.
- Counters such as wears are kept by `log_wear`, once per piece and day.
- Limits are enforced by triggers and by `srv_consume`, which locks the row so parallel requests cannot pass together.
- `clothing_embeddings` holds a 512-number CLIP fingerprint with an HNSW index. `match_items` finds look-alikes among the person's own pieces.
- Sharing: an invited person gets `shared_view`, which leaves out price, notes, brand and originals.

## Storage

Nine buckets, all private: `profile-images`, `wardrobe-originals`, `wardrobe-cutouts`, `wardrobe-thumbnails`, `colour-analysis`, `try-on-inputs`, `try-on-results`, `outfit-boards`, `shopping-images`. The first folder of every path is the person's id, and policies check it. Types and sizes are limited per bucket. Hourly cleanup removes selfies after 1 hour, try-on photos after 24 hours, and unsaved previews after 7 days. `outfit-boards` is ready but unused: boards are saved as outfits.

## Scheduled jobs

Daily upkeep at 20:30 UTC (laundry dates, event and laundry reminders, finished challenges, old AI records). Hourly maintenance at five past (file cleanup and the morning notification).

## Changing it

Add a new file in `supabase/migrations`, run `supabase db reset` locally, then `supabase test db` and `pnpm db:types`. Never edit a migration that is already live.

## Relationships

`owner_id` links to `profiles` are left out below the first few, because every personal table has one.

```mermaid
erDiagram
  ai_conversations ||--o{ ai_messages : ""
  challenges ||--o{ challenge_participants : ""
  clothing_categories ||--o{ clothing_items : ""
  clothing_categories ||--o{ shopping_candidates : ""
  clothing_categories ||--o{ wishlists : ""
  clothing_items ||--o{ clothing_colours : ""
  clothing_items ||--o{ clothing_compatibility : ""
  clothing_items ||--o{ clothing_embeddings : ""
  clothing_items ||--o{ clothing_images : ""
  clothing_items ||--o{ clothing_tag_relations : ""
  clothing_items ||--o{ collection_items : ""
  clothing_items ||--o{ laundry_records : ""
  clothing_items ||--o{ outfit_items : ""
  clothing_items ||--o{ packing_items : ""
  clothing_items ||--o{ shopping_candidates : ""
  clothing_items ||--o{ virtual_try_on_jobs : ""
  clothing_items ||--o{ wear_history : ""
  clothing_tags ||--o{ clothing_tag_relations : ""
  collections ||--o{ collection_items : ""
  events ||--o{ outfit_calendar : ""
  events ||--o{ wear_history : ""
  outfits ||--o{ outfit_calendar : ""
  outfits ||--o{ outfit_feedback : ""
  outfits ||--o{ outfit_items : ""
  outfits ||--o{ sharing_invitations : ""
  outfits ||--o{ wear_history : ""
  plans ||--o{ subscriptions : ""
  shopping_candidates ||--o{ virtual_try_on_jobs : ""
  shopping_candidates ||--o{ wishlists : ""
  travel_plans ||--o{ packing_items : ""
  wardrobes ||--o{ clothing_items : ""
  wardrobes ||--o{ sharing_invitations : ""
  wardrobes ||--o{ wardrobe_members : ""
  profiles ||--o{ clothing_items : "owns"
  profiles ||--o{ outfits : "owns"
  profiles ||--o{ subscriptions : "owns"
  profiles ||--o{ wardrobes : "owns"
```
