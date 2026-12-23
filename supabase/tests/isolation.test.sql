begin;
create extension if not exists pgtap with schema extensions;
select plan(29);
-- Two people, A and B, and an administrator.
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
 ('aaaaaaaa-0000-4000-8000-000000000001','a@test.local','{"display_name":"A"}','authenticated','authenticated'),
 ('bbbbbbbb-0000-4000-8000-000000000002','b@test.local','{"display_name":"B"}','authenticated','authenticated'),
 ('cccccccc-0000-4000-8000-000000000003','c@test.local','{}','authenticated','authenticated');
insert into public.admin_roles values ('cccccccc-0000-4000-8000-000000000003','support');
select is((select count(*)::int from public.wardrobes where owner_id = 'aaaaaaaa-0000-4000-8000-000000000001'), 1, 'sign-up creates a wardrobe');
select is((select count(*)::int from pg_tables t where schemaname='public' and not rowsecurity), 0, 'every public table has row level security');

create function pg_temp.act(u text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('role', 'authenticated', true) $$;
select pg_temp.act('aaaaaaaa-0000-4000-8000-000000000001');
insert into public.clothing_items (id, owner_id, name, category, wardrobe_id) select '11111111-0000-4000-8000-000000000001', id, 'A shirt', 'shirt', (select w.id from public.wardrobes w) from public.profiles;
insert into public.clothing_images (item_id, kind, bucket, path) values ('11111111-0000-4000-8000-000000000001','thumbnail','wardrobe-thumbnails','aaaaaaaa-0000-4000-8000-000000000001/t.webp'),('11111111-0000-4000-8000-000000000001','original','wardrobe-originals','aaaaaaaa-0000-4000-8000-000000000001/o.webp');
insert into public.outfits (id, owner_id, name) values ('22222222-0000-4000-8000-000000000001','aaaaaaaa-0000-4000-8000-000000000001','A look');
insert into public.outfit_items values ('22222222-0000-4000-8000-000000000001','11111111-0000-4000-8000-000000000001','top');
insert into storage.objects (bucket_id, name) values ('wardrobe-thumbnails','aaaaaaaa-0000-4000-8000-000000000001/t.webp'),('wardrobe-originals','aaaaaaaa-0000-4000-8000-000000000001/o.webp');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('wardrobe-originals','bbbbbbbb-0000-4000-8000-000000000002/x.webp') $$, '42501', null, 'cannot upload into another folder');
select is(public.log_wear(array['11111111-0000-4000-8000-000000000001']::uuid[]), 1, 'wear is logged');
select is(public.log_wear(array['11111111-0000-4000-8000-000000000001']::uuid[]), 0, 'the same day is not counted twice');
select results_eq($$ select wear_count, status::text from public.clothing_items $$, $$ values (1, 'needs_washing') $$, 'a worn shirt goes to the laundry');
update public.clothing_items set status = 'washing'; update public.clothing_items set status = 'available';
select is((select wears_since_wash from public.clothing_items), 0, 'washing resets the counter');
select is((select count(*)::int from public.laundry_records), 3, 'laundry history is recorded');
select throws_ok($$ update public.subscriptions set plan_id = 'pro' $$, '42501', null, 'cannot upgrade yourself');
select throws_ok($$ insert into public.usage_records values ('aaaaaaaa-0000-4000-8000-000000000001','outfits',current_date,-5) $$, '42501', null, 'cannot edit usage');
select throws_ok($$ select public.srv_consume('aaaaaaaa-0000-4000-8000-000000000001','vision') $$, '42501', null, 'server functions are not callable');
select throws_ok($$ select public.admin_overview() $$, '42501', null, 'a normal user is not an admin');
select is((select (public.consume_usage('outfits') ->> 'allowed')::boolean and (public.consume_usage('outfits') ->> 'allowed')::boolean and (public.consume_usage('outfits') ->> 'allowed')::boolean), true, 'three generations are free');
select is((public.consume_usage('outfits') ->> 'allowed')::boolean, false, 'the fourth is refused');

select pg_temp.act('bbbbbbbb-0000-4000-8000-000000000002');
select is((select count(*)::int from public.clothing_items), 0, 'B cannot see A''s clothes');
select is((select count(*)::int from storage.objects), 0, 'B cannot see A''s files');
select is((select count(*)::int from public.outfits) + (select count(*)::int from public.wear_history) + (select count(*)::int from public.clothing_images), 0, 'nor looks, wears or images');
select lives_ok($$ update public.clothing_items set name = 'hacked' $$, 'an update simply matches nothing');
insert into public.outfits (id, owner_id) values ('33333333-0000-4000-8000-000000000001','bbbbbbbb-0000-4000-8000-000000000002');
select throws_ok($$ insert into public.outfit_items values ('33333333-0000-4000-8000-000000000001','11111111-0000-4000-8000-000000000001','top') $$, '42501', null, 'cannot put A''s shirt in B''s look');
select throws_ok($$ insert into public.wear_history (owner_id, item_id) values ('bbbbbbbb-0000-4000-8000-000000000002','11111111-0000-4000-8000-000000000001') $$, '42501', null, 'cannot log wears on A''s shirt');

select pg_temp.act('aaaaaaaa-0000-4000-8000-000000000001');
insert into public.sharing_invitations (id, owner_id, wardrobe_id, token) select '44444444-0000-4000-8000-000000000001', owner_id, id, 'tok' from public.wardrobes;
select pg_temp.act('bbbbbbbb-0000-4000-8000-000000000002');
select lives_ok($$ select public.accept_invitation('tok') $$, 'B accepts the invitation');
select is((select count(*)::int from public.clothing_items), 0, 'B never reads the full rows of a shared wardrobe');
select is((select jsonb_array_length(public.shared_view(wardrobe => (select id from public.wardrobes where owner_id <> auth.uid())) -> 'items')), 1, 'B sees the shared pieces');
select ok(not (public.shared_view(wardrobe => (select id from public.wardrobes where owner_id <> auth.uid())) -> 'items' -> 0 ?| array['purchase_price','notes','size']), 'without prices or notes');
select results_eq($$ select kind from public.clothing_images $$, $$ values ('thumbnail') $$, 'but never the original photo');
select is((select count(*)::int from storage.objects), 1, 'and only the thumbnail file');
select pg_temp.act('aaaaaaaa-0000-4000-8000-000000000001');
delete from public.sharing_invitations;
select pg_temp.act('bbbbbbbb-0000-4000-8000-000000000002');
select is((select count(*)::int from public.clothing_items), 0, 'revoking ends access');

select pg_temp.act('cccccccc-0000-4000-8000-000000000003');
select is((select count(*)::int from public.clothing_items), 0, 'an administrator cannot browse wardrobes');
select ok((public.admin_overview() ->> 'items')::int >= 1, 'but can see totals');
select * from finish();
rollback;
