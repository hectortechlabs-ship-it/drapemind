-- A function that has been idle can take longer than pg_net's default of five seconds to answer.
create or replace function private.call_maintenance() returns void language plpgsql security definer set search_path = '' as $$
declare base text := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url'); begin
  if base is null then return; end if;
  perform net.http_post(url := base || '/functions/v1/maintenance', body := '{}'::jsonb, timeout_milliseconds := 60000, headers := jsonb_build_object('Content-Type','application/json',
    'x-maintenance-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'maintenance_secret')));
end $$;
