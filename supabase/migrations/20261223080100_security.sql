-- Functions, triggers, grants and row level security.
-- Stated explicitly because newer Supabase projects do not grant table access by default. Narrowed further down.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- ───────────── entitlement helpers (private schema: never exposed through the API) ─────────────
create function private.plan_of(uid uuid) returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select case when s.status in ('active','authenticated','trialing')
      and (s.current_period_end is null or s.current_period_end > now() - interval '3 days') then s.plan_id else 'free' end
    from public.subscriptions s where s.owner_id = uid), 'free') $$;
create function private.limit_of(uid uuid, metric text) returns int language sql stable security definer set search_path = '' as $$
  select coalesce((p.limits ->> metric)::int, 0) from public.plans p where p.id = private.plan_of(uid) $$;
-- Atomic check-and-increment. Metrics ending in _monthly reset each month, the rest each day.
create function private.consume(uid uuid, metric text, amount int default 1) returns jsonb
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare lim int := private.limit_of(uid, consume.metric); total int;
  p date := case when consume.metric like '%\_monthly' then date_trunc('month', now())::date else current_date end;
begin
  if amount < 1 or amount > 50 then raise exception 'invalid amount'; end if;
  insert into public.usage_records as u (owner_id, metric, period, used)
    select uid, consume.metric, p, amount where amount <= lim
    on conflict (owner_id, metric, period) do update set used = u.used + amount where u.used + amount <= lim
    returning used into total;
  if total is null then
    select used into total from public.usage_records u where u.owner_id = uid and u.metric = consume.metric and u.period = p;
    return jsonb_build_object('allowed', false, 'used', coalesce(total, 0), 'limit', lim);
  end if;
  return jsonb_build_object('allowed', true, 'used', total, 'limit', lim);
end $$;
create function private.refund(uid uuid, metric text) returns void language sql security definer set search_path = '' as $$
  update public.usage_records u set used = greatest(0, used - 1) where u.owner_id = uid and u.metric = refund.metric
    and u.period = case when refund.metric like '%\_monthly' then date_trunc('month', now())::date else current_date end $$;
create function private.has_admin(roles text[]) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_roles a where a.user_id = (select auth.uid()) and a.role = any (roles || array['owner'])) $$;
create function private.can_view_wardrobe(w uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.wardrobe_members m where m.wardrobe_id = w and m.user_id = (select auth.uid())) $$;
create function private.owns_wardrobe(w uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.wardrobes x where x.id = w and x.owner_id = (select auth.uid())) $$;
create function private.can_view_outfit(o uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.sharing_invitations s where s.outfit_id = o and s.status = 'accepted' and s.accepted_by = (select auth.uid())) $$;
-- Someone this item was shared with, through a wardrobe or a single look.
create function private.can_see_item(i uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.clothing_items c join public.wardrobe_members m on m.wardrobe_id = c.wardrobe_id where c.id = i and m.user_id = (select auth.uid()))
    or exists (select 1 from public.sharing_invitations s join public.outfit_items oi on oi.outfit_id = s.outfit_id
      where oi.item_id = i and s.status = 'accepted' and s.accepted_by = (select auth.uid())) $$;
grant usage on schema private to authenticated, service_role;
revoke execute on all functions in schema private from public;
grant execute on function private.has_admin(text[]), private.can_view_wardrobe(uuid), private.owns_wardrobe(uuid),
  private.can_view_outfit(uuid), private.can_see_item(uuid) to authenticated;
grant execute on all functions in schema private to service_role;

-- ───────────── triggers ─────────────
create function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name) values (new.id,
    left(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 80));
  insert into public.user_preferences (owner_id) values (new.id);
  insert into public.notification_preferences (owner_id) values (new.id);
  insert into public.wardrobes (owner_id, name, is_default) values (new.id, 'Home', true);
  insert into public.subscriptions (owner_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

create function private.enforce_item_limit() returns trigger language plpgsql security definer set search_path = '' as $$
declare lim int := private.limit_of(new.owner_id, 'items'); n int;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 1));
  select count(*) into n from public.clothing_items where owner_id = new.owner_id;
  if n >= lim then raise exception 'ITEM_LIMIT_REACHED' using errcode = 'P0001', detail = lim::text; end if;
  return new;
end $$;
create trigger enforce_item_limit before insert on public.clothing_items for each row execute function private.enforce_item_limit();

create function private.track_status() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    insert into public.laundry_records (owner_id, item_id, from_status, to_status) values (new.owner_id, new.id, old.status, new.status);
    if new.status = 'available' then new.available_on := null;
      if old.status in ('washing','drying','ironing','dry_cleaner') then new.wears_since_wash := 0; end if;
    end if;
  end if;
  return new;
end $$;
create trigger track_status before update of status on public.clothing_items for each row execute function private.track_status();

create function private.sync_wear() returns trigger language plpgsql security definer set search_path = '' as $$
declare i uuid := coalesce(new.item_id, old.item_id);
begin
  update public.clothing_items c set
    wear_count = (select count(*) from public.wear_history w where w.item_id = i),
    last_worn_on = (select max(worn_on) from public.wear_history w where w.item_id = i),
    wears_since_wash = greatest(0, c.wears_since_wash + case when tg_op = 'INSERT' then 1 else -1 end)
  where c.id = i;
  if tg_op = 'INSERT' and new.worn_on >= current_date - 1 then
    update public.clothing_items c set status = 'needs_washing' from public.clothing_categories k
    where c.id = i and k.slug = c.category and c.status in ('available','worn')
      and k.wash_after_wears is not null and c.wears_since_wash >= k.wash_after_wears;
  end if;
  return null;
end $$;
create trigger sync_wear after insert or delete on public.wear_history for each row execute function private.sync_wear();

-- Cross-table ownership: a row may only point at things its owner owns.
create function private.assert_same_owner() returns trigger language plpgsql security definer set search_path = '' as $$
declare o uuid; j jsonb := to_jsonb(new);
begin
  if tg_table_name = 'outfit_items' then select owner_id into o from public.outfits where id = new.outfit_id;
  elsif tg_table_name = 'collection_items' then select owner_id into o from public.collections where id = new.collection_id;
  elsif tg_table_name = 'clothing_tag_relations' then select owner_id into o from public.clothing_tags where id = new.tag_id;
  elsif tg_table_name = 'packing_items' then select owner_id into o from public.travel_plans where id = new.plan_id;
  else o := (j ->> 'owner_id')::uuid; end if;
  if (j ->> 'item_id') is not null and not exists (select 1 from public.clothing_items where id = (j ->> 'item_id')::uuid and owner_id = o)
    or (j ->> 'item_a') is not null and 2 <> (select count(*) from public.clothing_items where id in ((j ->> 'item_a')::uuid, (j ->> 'item_b')::uuid) and owner_id = o)
    or (j ->> 'outfit_id') is not null and not exists (select 1 from public.outfits where id = (j ->> 'outfit_id')::uuid and owner_id = o)
    or (j ->> 'event_id') is not null and not exists (select 1 from public.events where id = (j ->> 'event_id')::uuid and owner_id = o)
    or (j ->> 'candidate_id') is not null and not exists (select 1 from public.shopping_candidates where id = (j ->> 'candidate_id')::uuid and owner_id = o)
    or (j ->> 'wardrobe_id') is not null and not exists (select 1 from public.wardrobes where id = (j ->> 'wardrobe_id')::uuid and owner_id = o)
  then raise exception 'OWNER_MISMATCH' using errcode = '42501'; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['outfit_items','collection_items','clothing_tag_relations','packing_items','clothing_compatibility',
    'outfit_feedback','outfit_calendar','wear_history','clothing_items','wishlists','sharing_invitations','virtual_try_on_jobs','shopping_candidates'] loop
    execute format('create trigger assert_same_owner before insert or update on public.%I for each row execute function private.assert_same_owner()', t);
  end loop; end $$;
revoke execute on all functions in schema private from public, anon;

-- ───────────── row level security ─────────────
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
  -- Full control over your own rows.
  foreach t in array array['user_preferences','user_measurements','style_profiles','style_quiz_responses','colour_profiles',
    'clothing_tags','clothing_compatibility','collections','events','outfit_feedback','outfit_recommendations','outfit_calendar',
    'wear_history','shopping_candidates','shopping_recommendations','purchase_comparisons','wishlists','wardrobe_gap_reports',
    'wardrobe_analytics','travel_plans','ai_conversations','notification_preferences','user_devices','challenge_participants'] loop
    execute format('create policy own_all on public.%I for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', t);
  end loop;
  -- Written only by the server; readable by the owner.
  foreach t in array array['laundry_records','ai_processing_jobs','subscriptions','payment_transactions','usage_records'] loop
    execute format('create policy own_read on public.%I for select to authenticated using (owner_id = (select auth.uid()))', t);
    execute format('revoke insert, update, delete, truncate on public.%I from authenticated', t);
  end loop;
end $$;
create policy own_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy own_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy own_write on public.wardrobes for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy member_read on public.wardrobes for select to authenticated using (private.can_view_wardrobe(id));
create policy member_read on public.wardrobe_members for select to authenticated using (user_id = (select auth.uid()) or private.owns_wardrobe(wardrobe_id));
create policy member_remove on public.wardrobe_members for delete to authenticated using (user_id = (select auth.uid()) or private.owns_wardrobe(wardrobe_id));
create policy own_all on public.clothing_items for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy own_all on public.outfits for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
-- Children of items: writable by the owner, readable by whoever can read the item (minus originals).
create policy own_all on public.clothing_images for all to authenticated
  using (exists (select 1 from public.clothing_items i where i.id = item_id and i.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.clothing_items i where i.id = item_id and i.owner_id = (select auth.uid())) and split_part(path, '/', 1) = (select auth.uid())::text);
create policy shared_read on public.clothing_images for select to authenticated
  using (kind <> 'original' and private.can_see_item(item_id));
create policy own_all on public.clothing_colours for all to authenticated
  using (exists (select 1 from public.clothing_items i where i.id = item_id and i.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.clothing_items i where i.id = item_id and i.owner_id = (select auth.uid())));
create policy own_all on public.clothing_embeddings for all to authenticated
  using (exists (select 1 from public.clothing_items i where i.id = item_id and i.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.clothing_items i where i.id = item_id and i.owner_id = (select auth.uid())));
create policy own_all on public.clothing_tag_relations for all to authenticated
  using (exists (select 1 from public.clothing_tags g where g.id = tag_id and g.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.clothing_tags g where g.id = tag_id and g.owner_id = (select auth.uid())));
create policy own_all on public.collection_items for all to authenticated
  using (exists (select 1 from public.collections c where c.id = collection_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.collections c where c.id = collection_id and c.owner_id = (select auth.uid())));
create policy own_all on public.outfit_items for all to authenticated
  using (exists (select 1 from public.outfits o where o.id = outfit_id and o.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.outfits o where o.id = outfit_id and o.owner_id = (select auth.uid())));
create policy own_all on public.packing_items for all to authenticated
  using (exists (select 1 from public.travel_plans p where p.id = plan_id and p.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.travel_plans p where p.id = plan_id and p.owner_id = (select auth.uid())));
create policy own_all on public.ai_messages for all to authenticated
  using (exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.owner_id = (select auth.uid())));
create policy own_read on public.virtual_try_on_jobs for select to authenticated using (owner_id = (select auth.uid()));
create policy own_save on public.virtual_try_on_jobs for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke insert, update, delete, truncate on public.virtual_try_on_jobs from authenticated;
grant update (is_saved) on public.virtual_try_on_jobs to authenticated;
create policy own_read on public.notifications for select to authenticated using (owner_id = (select auth.uid()));
create policy own_mark on public.notifications for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy own_delete on public.notifications for delete to authenticated using (owner_id = (select auth.uid()));
revoke insert, update, truncate on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy own_all on public.sharing_invitations for select to authenticated using (owner_id = (select auth.uid()) or accepted_by = (select auth.uid()));
create policy own_insert on public.sharing_invitations for insert to authenticated with check (owner_id = (select auth.uid()) and status = 'pending' and accepted_by is null);
create policy own_delete on public.sharing_invitations for delete to authenticated using (owner_id = (select auth.uid()));
create policy own_read on public.consent_records for select to authenticated using (owner_id = (select auth.uid()));
create policy own_insert on public.consent_records for insert to authenticated with check (owner_id = (select auth.uid()));
create policy own_read on public.support_tickets for select to authenticated using (owner_id = (select auth.uid()) or private.has_admin(array['support']));
create policy own_insert on public.support_tickets for insert to authenticated with check (owner_id = (select auth.uid()) and status = 'open');
-- The public contact form: write only, always with a reply address, and capped so it cannot be flooded.
create policy visitor_insert on public.support_tickets for insert to anon with check (owner_id is null and email ~ '^\S+@\S+\.\S+$' and char_length(email) <= 254 and status = 'open');
grant insert (owner_id, email, subject, message) on public.support_tickets to anon;
create function private.limit_visitor_tickets() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.owner_id is null and (select count(*) >= 40 from public.support_tickets where owner_id is null and created_at > now() - interval '1 hour') then raise exception 'TOO_MANY_MESSAGES'; end if;
  return new;
end $$;
create trigger limit_visitor_tickets before insert on public.support_tickets for each row execute function private.limit_visitor_tickets();
create policy admin_update on public.support_tickets for update to authenticated using (private.has_admin(array['support'])) with check (private.has_admin(array['support']));
create policy admin_read on public.admin_roles for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete, truncate on public.admin_roles, public.audit_logs, public.weather_cache from authenticated;
create policy admin_read on public.audit_logs for select to authenticated using (private.has_admin(array['operations']));
-- Reference data anyone may read.
create policy read_all on public.clothing_categories for select to anon, authenticated using (true);
create policy read_all on public.plans for select to anon, authenticated using (active);
create policy read_all on public.challenges for select to anon, authenticated using (active);
create policy read_all on public.feature_flags for select to anon, authenticated using (true);
grant select on public.clothing_categories, public.plans, public.challenges, public.feature_flags to anon;
revoke insert, update, delete, truncate on public.clothing_categories, public.plans, public.challenges, public.feature_flags from authenticated;

-- ───────────── API functions ─────────────
create function public.consume_usage(metric text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED' using errcode = '42501'; end if;
  if metric not in ('outfits') then raise exception 'metric is metered by the server' using errcode = '42501'; end if;
  return private.consume(auth.uid(), metric);
end $$;
create function public.my_entitlements() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('plan', p.id, 'name', p.name, 'limits', p.limits, 'features', p.features,
    'items', (select count(*) from public.clothing_items where owner_id = auth.uid()),
    'usage', coalesce((select jsonb_object_agg(u.metric, u.used) from public.usage_records u where u.owner_id = auth.uid()
      and u.period = case when u.metric like '%\_monthly' then date_trunc('month', now())::date else current_date end), '{}'))
  from public.plans p where p.id = private.plan_of(auth.uid()) $$;
create function public.match_items(query_embedding extensions.vector(512), min_similarity double precision default 0.8, match_count int default 8)
returns table (item_id uuid, similarity double precision) language sql stable security invoker set search_path = '' as $$
  select e.item_id, 1 - (e.embedding operator(extensions.<=>) query_embedding) from public.clothing_embeddings e
  join public.clothing_items i on i.id = e.item_id and i.owner_id = (select auth.uid())
  where 1 - (e.embedding operator(extensions.<=>) query_embedding) >= min_similarity
  order by e.embedding operator(extensions.<=>) query_embedding limit least(match_count, 50) $$;
create function public.log_wear(item_ids uuid[], outfit uuid default null, worn date default current_date, event uuid default null)
returns int language plpgsql security invoker set search_path = '' as $$
declare n int; begin
  if worn > current_date + 1 then raise exception 'FUTURE_DATE'; end if;
  insert into public.wear_history (owner_id, item_id, outfit_id, event_id, worn_on)
    select (select auth.uid()), x, outfit, event, worn from unnest(item_ids) x on conflict (item_id, worn_on) do nothing;
  get diagnostics n = row_count;
  if outfit is not null then update public.outfit_calendar set status = 'worn' where outfit_id = outfit and planned_on = worn; end if;
  return n;
end $$;
create function public.confirm_purchase(candidate uuid) returns uuid language plpgsql security invoker set search_path = '' as $$
declare c public.shopping_candidates; new_id uuid; begin
  select * into c from public.shopping_candidates where id = candidate and owner_id = (select auth.uid()) for update;
  if c.id is null then raise exception 'NOT_FOUND'; end if;
  if c.item_id is not null then return c.item_id; end if;
  insert into public.clothing_items (owner_id, name, category, pattern, material, fit, brand, seasons, occasions, formality, warmth,
    purchase_date, purchase_price, currency, condition, user_verified, wardrobe_id)
  values (c.owner_id, c.name, c.category, coalesce(c.attributes ->> 'pattern', 'solid'), c.attributes ->> 'material', c.attributes ->> 'fit', c.brand,
    coalesce((select array_agg(v) from jsonb_array_elements_text(c.attributes -> 'seasons') v), '{}'),
    coalesce((select array_agg(v) from jsonb_array_elements_text(c.attributes -> 'occasions') v), '{}'),
    coalesce((c.attributes ->> 'formality')::smallint, 2), coalesce((c.attributes ->> 'warmth')::smallint, 2),
    current_date, c.price, c.currency, 'new', true, (select id from public.wardrobes where owner_id = c.owner_id and is_default)) returning id into new_id;
  insert into public.clothing_colours (item_id, hex, name, is_primary, position)
    select new_id, k ->> 'hex', k ->> 'name', ord = 1, ord - 1 from jsonb_array_elements(c.attributes -> 'colours') with ordinality as x(k, ord);
  update public.shopping_candidates set status = 'purchased', item_id = new_id, decided_at = now() where id = c.id;
  return new_id;
end $$;
create function public.accept_invitation(invite_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.sharing_invitations; begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED' using errcode = '42501'; end if;
  select * into s from public.sharing_invitations where token = invite_token for update;
  if s.id is null or s.status = 'revoked' or s.expires_at < now() or (s.status = 'accepted' and s.accepted_by <> auth.uid())
    then raise exception 'INVITATION_INVALID'; end if;
  if s.owner_id = auth.uid() then raise exception 'OWN_INVITATION'; end if;
  if s.wardrobe_id is not null then
    insert into public.wardrobe_members (wardrobe_id, user_id) values (s.wardrobe_id, auth.uid()) on conflict do nothing; end if;
  update public.sharing_invitations set status = 'accepted', accepted_by = auth.uid() where id = s.id;
  return jsonb_build_object('wardrobe_id', s.wardrobe_id, 'outfit_id', s.outfit_id);
end $$;
-- What a guest may know about shared clothes. Prices, notes, sizes, dates and history stay with the owner,
-- so guests never read clothing_items or outfits directly.
create function public.shared_view(wardrobe uuid default null, outfit uuid default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not (coalesce(private.can_view_wardrobe(wardrobe), false) or coalesce(private.can_view_outfit(outfit), false)) then raise exception 'NOT_FOUND'; end if;
  if wardrobe is not null and not private.can_view_wardrobe(wardrobe) or outfit is not null and not private.can_view_outfit(outfit) then raise exception 'NOT_FOUND'; end if;
  return jsonb_build_object('name', coalesce((select o.name from public.outfits o where o.id = outfit), (select w.name from public.wardrobes w where w.id = wardrobe)),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'category', i.category, 'pattern', i.pattern, 'fit', i.fit, 'formality', i.formality, 'warmth', i.warmth,
        'seasons', i.seasons, 'occasions', i.occasions, 'status', i.status,
        'colours', (select coalesce(jsonb_agg(jsonb_build_object('hex', c.hex, 'name', c.name) order by c.position), '[]') from public.clothing_colours c where c.item_id = i.id),
        'tags', (select coalesce(jsonb_agg(t.name), '[]') from public.clothing_tag_relations r join public.clothing_tags t on t.id = r.tag_id where r.item_id = i.id),
        'thumbnail', (select g.path from public.clothing_images g where g.item_id = i.id and g.kind = 'thumbnail'))), '[]')
      from public.clothing_items i where i.status <> 'archived' and (i.wardrobe_id = shared_view.wardrobe
        or exists (select 1 from public.outfit_items oi where oi.item_id = i.id and oi.outfit_id = shared_view.outfit))));
end $$;
create function private.revoke_member() returns trigger language plpgsql security definer set search_path = '' as $$
begin if old.wardrobe_id is not null and old.accepted_by is not null then
  delete from public.wardrobe_members where wardrobe_id = old.wardrobe_id and user_id = old.accepted_by; end if; return old; end $$;
create trigger revoke_member after delete on public.sharing_invitations for each row execute function private.revoke_member();
-- Everything the signed-in user owns, as one document. RLS applies.
create function public.export_my_data() returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare t text; part jsonb; out jsonb := '{}'; begin
  for t in select c.table_name::text from information_schema.columns c where c.table_schema = 'public' and c.column_name = 'owner_id' order by 1 loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]'') from public.%I x where owner_id = $1', t) into part using (select auth.uid());
    out := out || jsonb_build_object(t, part);
  end loop;
  return out || jsonb_build_object('exported_at', now(),
    'profile', (select to_jsonb(p) from public.profiles p where id = (select auth.uid())),
    'clothing_colours', (select coalesce(jsonb_agg(to_jsonb(k)), '[]') from public.clothing_colours k join public.clothing_items i on i.id = k.item_id where i.owner_id = (select auth.uid())),
    'clothing_images', (select coalesce(jsonb_agg(to_jsonb(k)), '[]') from public.clothing_images k join public.clothing_items i on i.id = k.item_id where i.owner_id = (select auth.uid())),
    'ai_messages', (select coalesce(jsonb_agg(to_jsonb(m)), '[]') from public.ai_messages m join public.ai_conversations c on c.id = m.conversation_id where c.owner_id = (select auth.uid())));
end $$;
-- Server-side wrappers for Edge Functions.
create function public.srv_consume(uid uuid, metric text) returns jsonb language sql security definer set search_path = '' as $$ select private.consume(uid, metric) $$;
create function public.srv_refund(uid uuid, metric text) returns void language sql security definer set search_path = '' as $$ select private.refund(uid, metric) $$;
create function public.srv_has_feature(uid uuid, feature text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plans p where p.id = private.plan_of(uid) and feature = any (p.features)) $$;

-- ───────────── admin (aggregates only: no wardrobe photographs, selfies or item data) ─────────────
create function public.admin_overview() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_admin(array['support','finance','operations']) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles), 'users_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'items', (select count(*) from public.clothing_items), 'outfits', (select count(*) from public.outfits),
    'plans', (select coalesce(jsonb_object_agg(plan_id, n), '{}') from (select plan_id, count(*) n from public.subscriptions where status in ('active','authenticated','trialing') group by 1) x),
    'revenue', (select coalesce(jsonb_agg(r), '[]') from (select currency, sum(amount) total, count(*) payments from public.payment_transactions where status = 'captured' and created_at > now() - interval '30 days' group by 1) r),
    'ai', (select coalesce(jsonb_agg(a), '[]') from (select kind, status, count(*) jobs, coalesce(sum(cost_usd), 0) cost_usd, coalesce(sum(input_tokens), 0) input_tokens, coalesce(sum(output_tokens), 0) output_tokens from public.ai_processing_jobs where created_at > now() - interval '30 days' group by 1, 2 order by 3 desc) a),
    'storage', (select coalesce(jsonb_agg(b), '[]') from (select bucket_id, count(*) files, coalesce(sum((metadata ->> 'size')::bigint), 0) bytes from storage.objects group by 1) b),
    'open_tickets', (select count(*) from public.support_tickets where status <> 'resolved'));
end $$;
create function public.admin_users(search text default '', page int default 0) returns table
  (id uuid, email text, display_name text, plan_id text, status text, items bigint, created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_admin(array['support','finance']) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  return query select p.id, u.email::text, p.display_name, s.plan_id, s.status, (select count(*) from public.clothing_items i where i.owner_id = p.id), p.created_at, u.last_sign_in_at
    from public.profiles p join auth.users u on u.id = p.id left join public.subscriptions s on s.owner_id = p.id
    where search = '' or u.email ilike '%' || search || '%' or p.display_name ilike '%' || search || '%'
    order by p.created_at desc limit 50 offset greatest(page, 0) * 50;
end $$;
create function public.admin_failed_jobs() returns table (id uuid, kind text, provider text, model text, error text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_admin(array['operations','support']) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  return query select * from (select j.id, j.kind, j.provider, j.model, left(j.error, 300), j.created_at from public.ai_processing_jobs j where j.status = 'failed'
    union all select v.id, 'try_on', v.provider, null, left(v.error, 300), v.created_at from public.virtual_try_on_jobs v where v.status = 'failed') x(id, kind, provider, model, error, created_at) order by 6 desc limit 100;
end $$;
create function public.admin_payments() returns setof public.payment_transactions language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_admin(array['finance']) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  return query select * from public.payment_transactions order by created_at desc limit 200;
end $$;
create function public.admin_set(target text, key text, value jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if target = 'flag' and private.has_admin(array['operations']) then
    update public.feature_flags f set enabled = (value #>> '{}')::boolean, updated_at = now() where f.key = admin_set.key;
  elsif target = 'plan' and private.has_admin(array['finance']) then
    update public.plans p set price_inr = coalesce((value ->> 'price_inr')::numeric, price_inr), price_usd = coalesce((value ->> 'price_usd')::numeric, price_usd),
      limits = coalesce(value -> 'limits', limits), razorpay_plan_id = coalesce(value ->> 'razorpay_plan_id', razorpay_plan_id),
      stripe_price_id = coalesce(value ->> 'stripe_price_id', stripe_price_id) where p.id = admin_set.key;
  elsif target = 'category' and private.has_admin(array['operations']) then
    update public.clothing_categories c set active = (value #>> '{}')::boolean where c.slug = admin_set.key;
  elsif target = 'announce' and private.has_admin(array['operations']) then
    insert into public.notifications (owner_id, kind, title, body) select p.id, 'announcement', left(admin_set.key, 120), left(value #>> '{}', 500) from public.profiles p;
  else raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  insert into public.audit_logs (actor_id, action, target, details) values (auth.uid(), 'admin.' || target, admin_set.key, value);
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.consume_usage(text), public.my_entitlements(), public.match_items(extensions.vector, double precision, int),
  public.log_wear(uuid[], uuid, date, uuid), public.confirm_purchase(uuid), public.accept_invitation(text), public.shared_view(uuid, uuid), public.export_my_data(),
  public.admin_overview(), public.admin_users(text, int), public.admin_failed_jobs(), public.admin_payments(), public.admin_set(text, text, jsonb) to authenticated;
revoke execute on function public.srv_consume(uuid, text), public.srv_refund(uuid, text), public.srv_has_feature(uuid, text) from authenticated;
grant execute on function public.srv_consume(uuid, text), public.srv_refund(uuid, text), public.srv_has_feature(uuid, text) to service_role;
alter publication supabase_realtime add table public.notifications, public.virtual_try_on_jobs;
