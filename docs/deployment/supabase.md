# Supabase

The live project is `ocffygcguqgbfjfndbgr`. The database, storage rules, scheduled jobs and all seven functions are already loaded.

## Finish the live project

1. **Site address.** [URL settings](https://supabase.com/dashboard/project/ocffygcguqgbfjfndbgr/auth/url-configuration): Site URL `https://drapemind.vercel.app`, redirect URLs `https://drapemind.vercel.app/**` and `drapemind://**`. Until this is set, confirmation emails point at localhost.
2. **Email.** Supabase's own mail service is only for trying things out and sends very few messages an hour. Add your SMTP provider under Authentication, Emails before inviting people.
3. **Passwords.** Turn on leaked password protection under Authentication, if your plan has it.
4. **Google, Apple, phone.** Switch each on under Authentication, Providers with its own credentials. Then set `NEXT_PUBLIC_AUTH_PROVIDERS` in Vercel, and `EXPO_PUBLIC_AUTH_PROVIDERS` for the phone, to the ones that are on, for example `google,phone`. Buttons stay hidden until then.
5. **Keys.** Edge Functions, Secrets. The names are in [.env.example](../../.env.example) under "Supabase secrets". Functions pick them up at once.

## Make yourself staff

Sign up in the app first. Then run this in the SQL editor with your own email:

```sql
insert into public.admin_roles (user_id, role)
select id, 'owner' from auth.users where email = 'you@example.com';
```

Roles: `owner` sees everything, `support` people and tickets, `finance` payments and plans, `operations` switches, jobs, announcements and the audit log. No role can open photos or wardrobes.

## Later changes

Link once with `npx supabase login` and `npx supabase link --project-ref ocffygcguqgbfjfndbgr`. Then:

```bash
npx supabase db push            # new migrations
npx supabase functions deploy   # all functions, using supabase/config.toml
```

The functions now live were deployed as one-line files that import this repository at a fixed commit. The first `functions deploy` replaces them with normal bundles, which is better if you ever make the repository private.

## A new project from scratch

Create a project, link it, run the two commands above, then tell the scheduled job where the project is:

```sql
select vault.create_secret('https://YOUR-REF.supabase.co', 'project_url');
```
