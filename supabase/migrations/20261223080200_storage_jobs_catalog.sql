-- Private storage, scheduled jobs and reference data.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
select b, b, false, mb * 1048576, array['image/jpeg','image/png','image/webp'] from (values
  ('profile-images', 5), ('wardrobe-originals', 15), ('wardrobe-cutouts', 10), ('wardrobe-thumbnails', 2), ('colour-analysis', 10),
  ('try-on-inputs', 15), ('try-on-results', 15), ('outfit-boards', 10), ('shopping-images', 15)) v(b, mb)
on conflict (id) do nothing;

-- Every object lives under <user id>/…
create policy dm_own_select on storage.objects for select to authenticated using ((storage.foldername(name))[1] = (select auth.uid())::text);
create policy dm_own_insert on storage.objects for insert to authenticated
  with check ((storage.foldername(name))[1] = (select auth.uid())::text and bucket_id <> 'try-on-results');
create policy dm_own_update on storage.objects for update to authenticated
  using ((storage.foldername(name))[1] = (select auth.uid())::text and bucket_id <> 'try-on-results')
  with check ((storage.foldername(name))[1] = (select auth.uid())::text and bucket_id <> 'try-on-results');
create policy dm_own_delete on storage.objects for delete to authenticated using ((storage.foldername(name))[1] = (select auth.uid())::text);
-- People you share with see cutouts and thumbnails of the shared pieces, never originals.
create policy dm_shared_select on storage.objects for select to authenticated using (
  bucket_id in ('wardrobe-cutouts','wardrobe-thumbnails')
  and exists (select 1 from public.clothing_images g where g.bucket = bucket_id and g.path = name));

insert into public.clothing_categories (slug, label, slot, wash_after_wears, sort) values
 ('tshirt','T-shirts','top',1,1),('shirt','Shirts','top',1,2),('polo','Polo shirts','top',1,3),('top','Tops','top',1,4),('blouse','Blouses','top',1,5),
 ('jeans','Jeans','bottom',4,10),('trousers','Trousers','bottom',2,11),('cargo','Cargo pants','bottom',2,12),('shorts','Shorts','bottom',1,13),('skirt','Skirts','bottom',2,14),
 ('dress','Dresses','onepiece',1,20),('jacket','Jackets','layer',8,30),('hoodie','Hoodies','layer',3,31),('sweater','Sweaters','layer',3,32),('blazer','Blazers','layer',6,33),
 ('suit','Suits','set',4,40),('kurta','Kurtas','top',1,41),('kurti','Kurtis','top',1,42),('saree','Sarees','drape',2,43),('lehenga','Lehengas','set',2,44),
 ('sherwani','Sherwanis','set',3,45),('dupatta','Dupattas','accessory',3,46),('ethnic','Ethnic wear','set',1,47),('sportswear','Sportswear','set',1,48),
 ('footwear','Footwear','footwear',null,50),('watch','Watches','accessory',null,60),('belt','Belts','accessory',null,61),('bag','Bags','accessory',null,62),
 ('jewellery','Jewellery','accessory',null,63),('sunglasses','Sunglasses','accessory',null,64),('hat','Hats','accessory',null,65),('accessory','Other accessories','accessory',null,66);

insert into public.plans (id, name, price_inr, price_usd, sort, limits, features) values
 ('free','Free',0,0,0,'{"items":50,"outfits":3,"vision":10,"stylist":10,"colour_monthly":1,"tryon_monthly":0}', '{}'),
 ('premium','Premium',199,4.99,1,'{"items":500,"outfits":40,"vision":60,"stylist":60,"colour_monthly":10,"tryon_monthly":0}','{colour,planner,travel,calendar}'),
 ('pro','Pro',399,9.99,2,'{"items":2000,"outfits":150,"vision":150,"stylist":200,"colour_monthly":30,"tryon_monthly":20}','{colour,planner,travel,calendar,tryon,compare,sharing}');
insert into public.challenges (id, name, description, days) values
 ('no-buy-7','Seven-day no-buy','Dress from what you own for a week.',7),
 ('no-buy-15','Fifteen-day no-buy','Two weeks of new combinations, no new clothes.',15),
 ('no-buy-30','Thirty-day no-buy','A month of wearing your whole wardrobe.',30);
insert into public.feature_flags (key, description) values
 ('stylist','Drapa, the AI stylist'),('vision','Photo recognition'),('try_on','Virtual try-on'),('payments','Paid plans');

-- ───────────── scheduled jobs ─────────────
create extension if not exists pg_cron;
create extension if not exists pg_net;
-- Shared secret between pg_cron and the maintenance function, generated in the database and never leaving it.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'maintenance_secret') where not exists (select 1 from vault.secrets where name = 'maintenance_secret');
create function public.srv_check_maintenance(candidate text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'maintenance_secret' and decrypted_secret = candidate) $$;
revoke execute on function public.srv_check_maintenance(text) from public, anon, authenticated;
grant execute on function public.srv_check_maintenance(text) to service_role;

create function private.daily_upkeep() returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.clothing_items set status = 'available' where available_on <= current_date and status in ('washing','drying','ironing','dry_cleaner','repair');
  insert into public.notifications (owner_id, kind, title, body, link, dedupe_key)
    select e.owner_id, 'event', e.title || ' is coming up', 'Plan what you will wear on ' || to_char(e.starts_on, 'FMDD Mon') || '.', '/app/calendar', 'event-' || e.id
    from public.events e join public.notification_preferences p on p.owner_id = e.owner_id and p.events
    where e.starts_on between current_date + 1 and current_date + 2 on conflict do nothing;
  insert into public.notifications (owner_id, kind, title, body, link, dedupe_key)
    select i.owner_id, 'laundry', 'Laundry is building up', count(*) || ' pieces are waiting to be washed.', '/app/laundry', 'laundry-' || date_trunc('week', now())::date
    from public.clothing_items i join public.notification_preferences p on p.owner_id = i.owner_id and p.laundry
    where i.status = 'needs_washing' group by i.owner_id having count(*) >= 5 on conflict do nothing;
  update public.challenge_participants p set status = 'completed' from public.challenges c where c.id = p.challenge_id and p.status = 'active' and p.started_on + c.days <= current_date;
  update public.ai_processing_jobs set status = 'failed', error = 'Timed out', finished_at = now() where status = 'processing' and created_at < now() - interval '1 hour';
  delete from public.ai_processing_jobs where created_at < now() - interval '180 days';
  delete from public.weather_cache where fetched_at < now() - interval '2 days';
end $$;
create function private.call_maintenance() returns void language plpgsql security definer set search_path = '' as $$
declare base text := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url'); begin
  if base is null then return; end if;
  perform net.http_post(url := base || '/functions/v1/maintenance', body := '{}'::jsonb, headers := jsonb_build_object('Content-Type','application/json',
    'x-maintenance-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'maintenance_secret')));
end $$;
revoke execute on all functions in schema private from public, anon;
revoke execute on function private.daily_upkeep(), private.call_maintenance() from authenticated;
select cron.schedule('drapemind-daily', '30 20 * * *', 'select private.daily_upkeep()');
select cron.schedule('drapemind-hourly', '5 * * * *', 'select private.call_maintenance()');

-- Used by the maintenance function: temporary personal photos past their retention window.
create function public.srv_expired_objects() returns table (bucket text, path text) language sql stable security definer set search_path = '' as $$
  select o.bucket_id, o.name from storage.objects o where
    (o.bucket_id = 'colour-analysis' and o.created_at < now() - interval '1 hour')
    or (o.bucket_id = 'try-on-inputs' and o.created_at < now() - interval '24 hours')
    or (o.bucket_id = 'try-on-results' and o.created_at < now() - interval '7 days'
        and not exists (select 1 from public.virtual_try_on_jobs j where j.result_path = o.name and j.is_saved))
  limit 500 $$;
create function public.srv_morning_recipients() returns table (owner_id uuid, tokens text[], look text, pieces text[])
language sql stable security definer set search_path = '' as $$
  select p.id, array(select d.push_token from public.user_devices d where d.owner_id = p.id and d.platform <> 'web'),
    (select o.name from public.outfit_calendar c join public.outfits o on o.id = c.outfit_id where c.owner_id = p.id and c.planned_on = (now() at time zone p.timezone)::date and c.status = 'planned' limit 1),
    array(select i.name from public.outfit_calendar c join public.outfit_items oi on oi.outfit_id = c.outfit_id join public.clothing_items i on i.id = oi.item_id
      where c.owner_id = p.id and c.planned_on = (now() at time zone p.timezone)::date and c.status = 'planned' limit 4)
  from public.profiles p join public.notification_preferences n on n.owner_id = p.id and n.morning_outfit
  where extract(hour from now() at time zone p.timezone) = n.morning_hour $$;
revoke execute on function public.srv_expired_objects(), public.srv_morning_recipients() from public, anon, authenticated;
grant execute on function public.srv_expired_objects(), public.srv_morning_recipients() to service_role;
