-- Whole outfits on one saved photo, made by the free Cloudflare allowance.
-- The photo stays until its owner deletes it (profile-images/<user id>/on-me/…). Pictures are remembered per outfit, so looking again is free.
alter table public.virtual_try_on_jobs add column item_ids uuid[] not null default '{}', add column look_key text;
create index virtual_try_on_jobs_look on public.virtual_try_on_jobs (owner_id, person_path, look_key);

-- The free allowance is shared by everyone, so it is counted per day and no longer sold as part of a plan.
update public.plans set limits = (limits - 'tryon_monthly') || jsonb_build_object('tryon', case id when 'free' then 8 when 'premium' then 15 else 25 end),
  features = array_remove(features, 'tryon');

create or replace function public.srv_expired_objects() returns table (bucket text, path text) language sql stable security definer set search_path = '' as $$
  select o.bucket_id, o.name from storage.objects o where
    (o.bucket_id = 'colour-analysis' and o.created_at < now() - interval '1 hour')
    or (o.bucket_id = 'try-on-inputs' and o.created_at < now() - interval '24 hours')
    or (o.bucket_id = 'try-on-results' and o.created_at < now() - interval '30 days'
        and not exists (select 1 from public.virtual_try_on_jobs j where j.result_path = o.name and j.is_saved))
  limit 500 $$;
