-- ════════════════════════════════════════════════════════════════
-- Birthday Wishes: Supabase schema (one page per birthday person)
-- Paste into Supabase → SQL Editor → Run. Safe to run again.
-- ════════════════════════════════════════════════════════════════

create extension if not exists unaccent with schema extensions;

-- ── Admins ───────────────────────────────────────────────────────
-- Only emails in this table can create or edit birthdays. Visitors don't log in.
create table if not exists public.admins (email text primary key);
alter table public.admins enable row level security;  -- no policies: hidden from the API

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- ── Birthdays (one row per person / page) ────────────────────────
-- slug = yyyyMMdd + first name, e.g. 19861210thandeka → 19861210thandeka.yourdomain.com
create table if not exists public.birthdays (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[0-9]{8}[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 63),
  first_name text not null check (char_length(first_name) between 1 and 60),
  last_name text not null default '' check (char_length(last_name) <= 60),
  birth_date date not null,
  tagline text not null default 'Here''s to {age} years of being amazing!' check (char_length(tagline) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Visual theme of the birthday site (see lib/themes.ts). The full list of 44 ids is set by the v0.10.0 section below.
alter table public.birthdays add column if not exists theme text not null default 'midnight';
alter table public.birthdays drop constraint if exists birthdays_theme_check;
alter table public.birthdays add constraint birthdays_theme_check check (theme in ('midnight', 'sky', 'sunset'));

create or replace function public.slug_part(t text)
returns text language sql immutable set search_path = public, extensions as $$
  select regexp_replace(lower(extensions.unaccent(coalesce(t, ''))), '[^a-z0-9]', '', 'g');
$$;

-- Builds the slug on insert (yyyyMMdd + first name). If it's taken, adds the
-- surname, then -2, -3… The slug never changes afterwards, so shared links keep working.
create or replace function public.birthdays_set_slug()
returns trigger language plpgsql set search_path = public as $$
declare base text; candidate text; n int := 1;
begin
  if tg_op = 'UPDATE' then
    new.slug := old.slug;
    new.updated_at := now();
    return new;
  end if;
  base := to_char(new.birth_date, 'YYYYMMDD') || left(public.slug_part(new.first_name), 40);
  if base = to_char(new.birth_date, 'YYYYMMDD') then base := base || 'birthday'; end if;
  candidate := base;
  if exists (select 1 from public.birthdays where slug = candidate) and public.slug_part(new.last_name) <> '' then
    candidate := left(base || public.slug_part(new.last_name), 60);
  end if;
  while exists (select 1 from public.birthdays where slug = candidate) loop
    n := n + 1;
    candidate := left(base, 58) || '-' || n;
  end loop;
  new.slug := candidate;
  return new;
end $$;

drop trigger if exists birthdays_set_slug on public.birthdays;
create trigger birthdays_set_slug before insert or update on public.birthdays
  for each row execute function public.birthdays_set_slug();

-- Visitors can open a birthday by its slug, but can't list everyone's birthdays.
create or replace function public.get_birthday(p_slug text)
returns setof public.birthdays language sql stable security definer set search_path = public as $$
  select * from public.birthdays where slug = lower(p_slug);
$$;
grant execute on function public.get_birthday(text) to anon, authenticated;

-- ── Wishes + media belong to a birthday ──────────────────────────
create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  birthday_id uuid not null references public.birthdays(id) on delete cascade,
  from_name text not null default '' check (char_length(from_name) <= 60),
  body text not null check (char_length(body) between 1 and 400),
  color text not null default 'pink' check (color in ('pink','sun','mint','sky','lilac')),
  created_at timestamptz not null default now()
);
create index if not exists wishes_birthday_idx on public.wishes (birthday_id, created_at);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  birthday_id uuid not null references public.birthdays(id) on delete cascade,
  kind text not null check (kind in ('image','video')),
  path text not null unique,
  caption text not null default '' check (char_length(caption) <= 120),
  in_balloons boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists media_birthday_idx on public.media (birthday_id, created_at);

-- ── Row Level Security ───────────────────────────────────────────
alter table public.birthdays enable row level security;
alter table public.wishes    enable row level security;
alter table public.media     enable row level security;

drop policy if exists "birthdays admin all" on public.birthdays;
create policy "birthdays admin all" on public.birthdays for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

do $$
declare t text;
begin
  foreach t in array array['wishes','media'] loop
    execute format('drop policy if exists "%1$s public read" on public.%1$I', t);
    execute format('drop policy if exists "%1$s admin insert" on public.%1$I', t);
    execute format('drop policy if exists "%1$s admin update" on public.%1$I', t);
    execute format('drop policy if exists "%1$s admin delete" on public.%1$I', t);
    execute format('create policy "%1$s public read" on public.%1$I for select to anon, authenticated using (true)', t);
    execute format('create policy "%1$s admin insert" on public.%1$I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "%1$s admin update" on public.%1$I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "%1$s admin delete" on public.%1$I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

-- ── Storage: files live under <birthday_id>/… in one public bucket ─
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('birthday-media', 'birthday-media', true, 52428800, array['image/*','video/*'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "birthday media admin insert" on storage.objects;
drop policy if exists "birthday media admin update" on storage.objects;
drop policy if exists "birthday media admin delete" on storage.objects;
drop policy if exists "birthday media admin list" on storage.objects;
create policy "birthday media admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'birthday-media' and (select public.is_admin()));
create policy "birthday media admin update" on storage.objects for update to authenticated
  using (bucket_id = 'birthday-media' and (select public.is_admin()));
create policy "birthday media admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'birthday-media' and (select public.is_admin()));
create policy "birthday media admin list" on storage.objects for select to authenticated
  using (bucket_id = 'birthday-media' and (select public.is_admin()));

-- ── Realtime: screens update by themselves when wishes/media change
do $$
declare t text;
begin
  foreach t in array array['wishes','media'] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ════════════════════════════════════════════════════════════════
-- LAST STEP: make yourself an admin (change the email), then run:
--   insert into public.admins (email) values ('you@example.com');
-- and create the same user under Authentication → Users → Add user.
-- ════════════════════════════════════════════════════════════════
-- Guest wishes: anyone with a birthday's link can post a wish (no login). Admins can hide or delete any wish.
alter table public.wishes add column if not exists hidden boolean not null default false;

drop policy if exists "wishes public read" on public.wishes;
create policy "wishes public read" on public.wishes for select to anon, authenticated
  using (not hidden or (select public.is_admin()));

drop policy if exists "wishes guest insert" on public.wishes;
create policy "wishes guest insert" on public.wishes for insert to anon, authenticated
  with check (not hidden);

-- Spam brake for guests (admins are exempt): 30 wishes per birthday per 10 minutes, 1000 in total.
create or replace function public.wishes_guest_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if (select count(*) from public.wishes
      where birthday_id = new.birthday_id and created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Lots of wishes are arriving right now. Please try again in a few minutes.';
  end if;
  if (select count(*) from public.wishes where birthday_id = new.birthday_id) >= 1000 then
    raise exception 'This birthday has reached its wish limit.';
  end if;
  new.created_at := now();  -- guests can't backdate wishes
  return new;
end $$;
drop trigger if exists wishes_guest_guard on public.wishes;
create trigger wishes_guest_guard before insert on public.wishes
  for each row execute function public.wishes_guest_guard();
-- Emoji reactions on wishes: ❤️ 🎊 🥳 🎁 🎉 👏 🥂. Anyone with the link can react; no login.
-- Counts live in one jsonb object, e.g. {"heart": 3, "cheers": 1}, so the emoji set can change
-- without new columns. Allowed keys are listed in react_to_wish() and lib/types.ts (REACTIONS).
alter table public.wishes add column if not exists reactions jsonb not null default '{}'::jsonb;
alter table public.wishes drop constraint if exists wishes_reactions_object;
alter table public.wishes add constraint wishes_reactions_object check (jsonb_typeof(reactions) = 'object');

-- Replaces the first version (three fixed counters), which never held any data.
drop function if exists public.react_to_wish(uuid, text, int);
alter table public.wishes drop column if exists hearts, drop column if exists claps, drop column if exists cakes;

-- Visitors can't update wishes directly; this changes one reaction count by +1 or -1 and nothing else.
create function public.react_to_wish(p_wish_id uuid, p_reaction text, p_delta int default 1)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare result jsonb;
begin
  if p_reaction not in ('heart', 'confetti', 'partying', 'gift', 'party', 'clap', 'cheers') then
    raise exception 'Unknown reaction';
  end if;
  if p_delta not in (1, -1) then raise exception 'Reactions change by one at a time'; end if;
  update public.wishes w
     set reactions = jsonb_set(w.reactions, array[p_reaction],
                               to_jsonb(greatest(0, coalesce((w.reactions ->> p_reaction)::int, 0) + p_delta)))
   where w.id = p_wish_id and not w.hidden
   returning w.reactions into result;
  return result;
end $$;
revoke all on function public.react_to_wish(uuid, text, int) from public;
grant execute on function public.react_to_wish(uuid, text, int) to anon, authenticated;
-- Reactions on photos and videos: same ❤️ 🥂 🥳 👏 as wishes, anyone with the link, no login.
alter table public.media add column if not exists reactions jsonb not null default '{}'::jsonb;
alter table public.media drop constraint if exists media_reactions_object;
alter table public.media add constraint media_reactions_object check (jsonb_typeof(reactions) = 'object');

-- Visitors can't update media rows; this changes one reaction count by +1 or -1 and nothing else.
create or replace function public.react_to_media(p_media_id uuid, p_reaction text, p_delta int default 1)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare result jsonb;
begin
  if p_reaction not in ('heart', 'cheers', 'partying', 'clap') then raise exception 'Unknown reaction'; end if;
  if p_delta not in (1, -1) then raise exception 'Reactions change by one at a time'; end if;
  update public.media m
     set reactions = jsonb_set(m.reactions, array[p_reaction],
                               to_jsonb(greatest(0, coalesce((m.reactions ->> p_reaction)::int, 0) + p_delta)))
   where m.id = p_media_id
   returning m.reactions into result;
  return result;
end $$;
revoke all on function public.react_to_media(uuid, text, int) from public;
grant execute on function public.react_to_media(uuid, text, int) to anon, authenticated;
-- ══ v0.9.0: countdown → celebration (48 h) → memories ══════════════════════════
-- Each birthday has a celebration day (defaults to the next birthday) and the time zone
-- of the admin who created it. Phases, all at midnight in that time zone:
--   countdown   before the celebration day: guests add sealed wishes (hidden until then)
--   celebration the first 48 hours from the celebration day's midnight: everything open
--   memories    after that: guests can view and react, but can't add wishes
alter table public.birthdays add column if not exists timezone text not null default 'Africa/Johannesburg';
alter table public.birthdays add column if not exists celebrate_on date;

-- The next birthday on or after today in a time zone (29 Feb → 28 Feb in other years).
create or replace function public.next_birthday(p_birth date, p_tz text)
returns date language plpgsql stable set search_path = public as $$
declare
  today date := (now() at time zone p_tz)::date;
  d date := (p_birth + make_interval(years => extract(year from today)::int - extract(year from p_birth)::int))::date;
begin
  if d < today then
    d := (p_birth + make_interval(years => extract(year from today)::int + 1 - extract(year from p_birth)::int))::date;
  end if;
  return d;
end $$;

-- Existing pages: this year's birthday if it has already come (keeps them celebrating/memories), else the next one.
update public.birthdays b
   set celebrate_on = case
     when (b.birth_date + make_interval(years => extract(year from (now() at time zone b.timezone))::int - extract(year from b.birth_date)::int))::date
          <= (now() at time zone b.timezone)::date
     then (b.birth_date + make_interval(years => extract(year from (now() at time zone b.timezone))::int - extract(year from b.birth_date)::int))::date
     else public.next_birthday(b.birth_date, b.timezone) end
 where celebrate_on is null;
alter table public.birthdays alter column celebrate_on set not null;

-- New pages default to the next birthday; time zones must be real IANA names.
create or replace function public.birthdays_set_defaults()
returns trigger language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown time zone: %', new.timezone;
  end if;
  if new.celebrate_on is null then
    new.celebrate_on := public.next_birthday(new.birth_date, new.timezone);
  end if;
  return new;
end $$;
drop trigger if exists birthdays_set_defaults on public.birthdays;
create trigger birthdays_set_defaults before insert or update of timezone, celebrate_on on public.birthdays
  for each row execute function public.birthdays_set_defaults();

-- Midnight at the start of the celebration day, in the page's time zone.
create or replace function public.birthday_reveal_at(p_birthday_id uuid)
returns timestamptz language sql stable security definer set search_path = public as $$
  select (celebrate_on::timestamp at time zone timezone) from public.birthdays where id = p_birthday_id;
$$;
create or replace function public.birthday_revealed(p_birthday_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(now() >= public.birthday_reveal_at(p_birthday_id), false);
$$;
create or replace function public.birthday_open_for_wishes(p_birthday_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(now() < public.birthday_reveal_at(p_birthday_id) + interval '48 hours', false);
$$;
grant execute on function public.birthday_revealed(uuid), public.birthday_open_for_wishes(uuid), public.birthday_reveal_at(uuid) to anon, authenticated;

-- Sealed until the celebration day (admins can always read); guests can only add while open.
drop policy if exists "wishes public read" on public.wishes;
create policy "wishes public read" on public.wishes for select to anon, authenticated
  using ((not hidden and public.birthday_revealed(birthday_id)) or (select public.is_admin()));
drop policy if exists "wishes guest insert" on public.wishes;
create policy "wishes guest insert" on public.wishes for insert to anon, authenticated
  with check (not hidden and public.birthday_open_for_wishes(birthday_id));

-- Reactions only once the page is revealed.
create or replace function public.react_to_wish(p_wish_id uuid, p_reaction text, p_delta int default 1)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare result jsonb;
begin
  if p_reaction not in ('heart', 'confetti', 'partying', 'gift', 'party', 'clap', 'cheers') then
    raise exception 'Unknown reaction';
  end if;
  if p_delta not in (1, -1) then raise exception 'Reactions change by one at a time'; end if;
  update public.wishes w
     set reactions = jsonb_set(w.reactions, array[p_reaction],
                               to_jsonb(greatest(0, coalesce((w.reactions ->> p_reaction)::int, 0) + p_delta)))
   where w.id = p_wish_id and not w.hidden and public.birthday_revealed(w.birthday_id)
   returning w.reactions into result;
  return result;
end $$;
create or replace function public.react_to_media(p_media_id uuid, p_reaction text, p_delta int default 1)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare result jsonb;
begin
  if p_reaction not in ('heart', 'cheers', 'partying', 'clap') then raise exception 'Unknown reaction'; end if;
  if p_delta not in (1, -1) then raise exception 'Reactions change by one at a time'; end if;
  update public.media m
     set reactions = jsonb_set(m.reactions, array[p_reaction],
                               to_jsonb(greatest(0, coalesce((m.reactions ->> p_reaction)::int, 0) + p_delta)))
   where m.id = p_media_id and public.birthday_revealed(m.birthday_id)
   returning m.reactions into result;
  return result;
end $$;

-- Everything a visitor's page needs in one call: the birthday, its phase and times,
-- the server clock (so countdowns don't trust the device clock) and the number of wishes.
create or replace function public.get_birthday_page(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  with b as (
    select bd.*, (bd.celebrate_on::timestamp at time zone bd.timezone) as reveal_at
    from public.birthdays bd where bd.slug = lower(p_slug)
  )
  select jsonb_build_object(
    'birthday', to_jsonb(b) - 'reveal_at',
    'reveal_at', b.reveal_at,
    'closes_at', b.reveal_at + interval '48 hours',
    'server_now', now(),
    'phase', case when now() < b.reveal_at then 'countdown'
                  when now() < b.reveal_at + interval '48 hours' then 'celebration'
                  else 'memories' end,
    'wish_count', (select count(*) from public.wishes w where w.birthday_id = b.id and not w.hidden)
  ) from b;
$$;
grant execute on function public.get_birthday_page(text) to anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- v0.10.0 · Theme library: 44 themes, per-page theme options, locked in Memories
-- A theme switch writes only theme + theme_options; nothing else about the page changes.
-- ─────────────────────────────────────────────────────────────
alter table public.birthdays drop constraint if exists birthdays_theme_check;
alter table public.birthdays add constraint birthdays_theme_check check (theme in (
  'midnight', 'sky', 'sunset', 'garden-tea', 'boho-picnic', 'rose-gold', 'spa-retreat', 'disco', 'roaring-twenties', 'luau', 'whiskey-lounge', 'black-tie-casino', 'braai', 'sports-bar', 'havana', 'winelands', 'golf', 'golden-jubilee', 'generations', 'shweshwe', 'neon-glow', 'street-skate', 'superheroes', 'dinosaurs', 'space', 'gaming', 'construction', 'pirates', 'race-cars', 'fairy-garden', 'mermaid', 'paris', 'pop-star', 'unicorn', 'ballet', 'winter', 'safari', 'carnival', 'movie-night', 'art-slime', 'farm', 'camping', 'babys-first', 'teddy-picnic'
));
-- Per-page theme options. Today: Sports Bar team colours, {"teamA": "#rrggbb", "teamB": "#rrggbb"}.
alter table public.birthdays add column if not exists theme_options jsonb not null default '{}'::jsonb;
alter table public.birthdays drop constraint if exists birthdays_theme_options_check;
alter table public.birthdays add constraint birthdays_theme_options_check check (
  jsonb_typeof(theme_options) = 'object'
  and (not theme_options ? 'teamA' or theme_options->>'teamA' ~ '^#[0-9A-Fa-f]{6}$')
  and (not theme_options ? 'teamB' or theme_options->>'teamB' ~ '^#[0-9A-Fa-f]{6}$')
);

-- Themes are locked once a page reaches Memories (48 hours after the reveal), for everyone.
create or replace function public.birthdays_theme_lock()
returns trigger language plpgsql set search_path = public as $$
begin
  if (new.theme is distinct from old.theme or new.theme_options is distinct from old.theme_options)
     and not public.birthday_open_for_wishes(old.id) then
    raise exception 'Themes are locked in Memories' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists birthdays_theme_lock on public.birthdays;
create trigger birthdays_theme_lock before update on public.birthdays
  for each row execute function public.birthdays_theme_lock();

-- ─────────────────────────────────────────────────────────────
-- v0.11.0 · Accounts: anyone can sign up (verified email or Google) and manage only their own pages.
-- Admins (public.admins) keep access to every page. Guests are unchanged: no account to leave a wish.
-- Supabase itself refuses sign-in until the email is verified ("Confirm email" on), so every
-- signed-in user here is verified.
-- ─────────────────────────────────────────────────────────────
alter table public.birthdays add column if not exists owner_id uuid references auth.users(id) on delete set null;
create index if not exists birthdays_owner_idx on public.birthdays (owner_id);

-- Pages made before accounts belong to the first admin who has signed up.
update public.birthdays set owner_id = (
  select u.id from auth.users u join public.admins a on lower(a.email) = lower(u.email)
  order by u.created_at limit 1
) where owner_id is null;

-- May the signed-in user change this page? (owner or admin)
create or replace function public.can_manage_birthday(p_birthday_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    public.is_admin()
    or exists (select 1 from public.birthdays where id = p_birthday_id and owner_id = auth.uid())
  );
$$;
grant execute on function public.can_manage_birthday(uuid) to anon, authenticated;

-- Same check for a storage path <birthday_id>/…
create or replace function public.can_manage_media_path(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then public.can_manage_birthday(split_part(p_name, '/', 1)::uuid) else false end;
$$;
grant execute on function public.can_manage_media_path(text) to authenticated;

-- The owner is always the person creating the page and can't be handed to someone else
-- (admins may reassign). Non-admins can have up to 25 pages.
create or replace function public.birthdays_owner_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- No signed-in user means the SQL editor or a migration: leave the owner as given.
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    if not public.is_admin() or new.owner_id is null then new.owner_id := auth.uid(); end if;
    if not public.is_admin()
       and (select count(*) from public.birthdays where owner_id = new.owner_id) >= 25 then
      raise exception 'You can have up to 25 birthday pages.' using errcode = 'P0001';
    end if;
  elsif new.owner_id is distinct from old.owner_id and not public.is_admin() then
    new.owner_id := old.owner_id;
  end if;
  return new;
end $$;
drop trigger if exists birthdays_owner_guard on public.birthdays;
create trigger birthdays_owner_guard before insert or update on public.birthdays
  for each row execute function public.birthdays_owner_guard();

-- Birthdays: owners and admins only (visitors read pages through get_birthday_page).
drop policy if exists "birthdays admin all" on public.birthdays;
drop policy if exists "birthdays owner select" on public.birthdays;
drop policy if exists "birthdays owner insert" on public.birthdays;
drop policy if exists "birthdays owner update" on public.birthdays;
drop policy if exists "birthdays owner delete" on public.birthdays;
create policy "birthdays owner select" on public.birthdays for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "birthdays owner insert" on public.birthdays for insert to authenticated
  with check (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "birthdays owner update" on public.birthdays for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()))
  with check (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "birthdays owner delete" on public.birthdays for delete to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));

-- Wishes + media: the page's owner (or an admin) manages them.
do $$
declare t text;
begin
  foreach t in array array['wishes','media'] loop
    execute format('drop policy if exists "%1$s admin insert" on public.%1$I', t);
    execute format('drop policy if exists "%1$s admin update" on public.%1$I', t);
    execute format('drop policy if exists "%1$s admin delete" on public.%1$I', t);
    execute format('drop policy if exists "%1$s owner insert" on public.%1$I', t);
    execute format('drop policy if exists "%1$s owner update" on public.%1$I', t);
    execute format('drop policy if exists "%1$s owner delete" on public.%1$I', t);
    execute format('create policy "%1$s owner insert" on public.%1$I for insert to authenticated with check (public.can_manage_birthday(birthday_id))', t);
    execute format('create policy "%1$s owner update" on public.%1$I for update to authenticated using (public.can_manage_birthday(birthday_id)) with check (public.can_manage_birthday(birthday_id))', t);
    execute format('create policy "%1$s owner delete" on public.%1$I for delete to authenticated using (public.can_manage_birthday(birthday_id))', t);
  end loop;
end $$;

-- Owners can read their page's sealed and hidden wishes, like admins.
drop policy if exists "wishes public read" on public.wishes;
create policy "wishes public read" on public.wishes for select to anon, authenticated
  using ((not hidden and public.birthday_revealed(birthday_id)) or public.can_manage_birthday(birthday_id));

-- The spam brake skips the page's owner and admins.
create or replace function public.wishes_guest_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.can_manage_birthday(new.birthday_id) then return new; end if;
  if (select count(*) from public.wishes
      where birthday_id = new.birthday_id and created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Lots of wishes are arriving right now. Please try again in a few minutes.';
  end if;
  if (select count(*) from public.wishes where birthday_id = new.birthday_id) >= 1000 then
    raise exception 'This birthday has reached its wish limit.';
  end if;
  new.created_at := now();  -- guests can't backdate wishes
  return new;
end $$;

-- Storage: files under <birthday_id>/… are managed by that page's owner (or an admin).
drop policy if exists "birthday media admin insert" on storage.objects;
drop policy if exists "birthday media admin update" on storage.objects;
drop policy if exists "birthday media admin delete" on storage.objects;
drop policy if exists "birthday media admin list" on storage.objects;
drop policy if exists "birthday media owner insert" on storage.objects;
drop policy if exists "birthday media owner update" on storage.objects;
drop policy if exists "birthday media owner delete" on storage.objects;
drop policy if exists "birthday media owner list" on storage.objects;
create policy "birthday media owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'birthday-media' and public.can_manage_media_path(name));
create policy "birthday media owner update" on storage.objects for update to authenticated
  using (bucket_id = 'birthday-media' and public.can_manage_media_path(name));
create policy "birthday media owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'birthday-media' and public.can_manage_media_path(name));
create policy "birthday media owner list" on storage.objects for select to authenticated
  using (bucket_id = 'birthday-media' and public.can_manage_media_path(name));

-- Admins see who owns each page.
create or replace function public.birthday_owners()
returns table (birthday_id uuid, email text) language sql stable security definer set search_path = public as $$
  select b.id, u.email::text from public.birthdays b left join auth.users u on u.id = b.owner_id
  where public.is_admin();
$$;
revoke execute on function public.birthday_owners() from public, anon;
grant execute on function public.birthday_owners() to authenticated;

-- Visitors' page data never includes the owner.
create or replace function public.get_birthday_page(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  with b as (
    select bd.*, (bd.celebrate_on::timestamp at time zone bd.timezone) as reveal_at
    from public.birthdays bd where bd.slug = lower(p_slug)
  )
  select jsonb_build_object(
    'birthday', to_jsonb(b) - 'reveal_at' - 'owner_id',
    'reveal_at', b.reveal_at,
    'closes_at', b.reveal_at + interval '48 hours',
    'server_now', now(),
    'phase', case when now() < b.reveal_at then 'countdown'
                  when now() < b.reveal_at + interval '48 hours' then 'celebration'
                  else 'memories' end,
    'wish_count', (select count(*) from public.wishes w where w.birthday_id = b.id and not w.hidden)
  ) from b;
$$;
-- The old get_birthday() (unused by the app) would return the owner; visitors use get_birthday_page.
revoke execute on function public.get_birthday(text) from public, anon, authenticated;
-- Trigger functions aren't API calls.
revoke execute on function public.birthdays_owner_guard() from public, anon, authenticated;
revoke execute on function public.wishes_guest_guard() from public, anon, authenticated;
revoke execute on function public.can_manage_media_path(text) from public, anon;

-- ─────────────────────────────────────────────────────────────
-- v0.13.0 · New page links: <celebration date>-<first name>-<code>, e.g. 20261225-amara-k7q2z9.
-- The date is this year's celebration day (not the birth year), so each year's page gets its own
-- link with the same pattern. The 6-character code makes links unique and hard to guess.
-- Existing pages keep their old links (19951225amara), which still work.
-- ─────────────────────────────────────────────────────────────
alter table public.birthdays drop constraint if exists birthdays_slug_check;
alter table public.birthdays add constraint birthdays_slug_check
  check (slug ~ '^[0-9]{8}-?[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 63);

-- 6 characters from an alphabet without look-alikes (no 0/o, 1/l/i).
create or replace function public.slug_code(n int default 6)
returns text language sql volatile set search_path = public as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random() * 31)::int, 1), '')
  from generate_series(1, n);
$$;
revoke execute on function public.slug_code(int) from public, anon, authenticated;

-- v0.13.1: security definer, so the trigger can call slug_code (which signed-in users
-- may not call directly) and its uniqueness check sees every page, not only the
-- user's own (row-level security hid other people's pages from the check).
-- Only the trigger can run it: execute is revoked from every API role below.
create or replace function public.birthdays_set_slug()
returns trigger language plpgsql security definer set search_path = public as $$
declare name_part text; candidate text;
begin
  if tg_op = 'UPDATE' then
    new.slug := old.slug;          -- links never change once shared
    new.updated_at := now();
    return new;
  end if;
  name_part := left(public.slug_part(new.first_name), 30);
  if name_part = '' then name_part := 'birthday'; end if;
  -- celebrate_on is filled in by birthdays_set_defaults, which runs first (triggers fire in name order).
  loop
    candidate := to_char(coalesce(new.celebrate_on, new.birth_date), 'YYYYMMDD') || '-' || name_part || '-' || public.slug_code(6);
    exit when not exists (select 1 from public.birthdays where slug = candidate);
  end loop;
  new.slug := candidate;
  return new;
end $$;
revoke execute on function public.birthdays_set_slug() from public, anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- v0.14.0 · Reports & moderation, plans, admin analytics & finance.
-- • Admins no longer see every page. They can open and act on a page only while it has an
--   open report, or while its owner has asked for a review of a hidden page.
-- • Anyone with a page link can report it (report_page): 1 per visitor per page per day,
--   at most 20 open reports per page. Reports live in a table the API can't read.
-- • Hidden pages: visitors see "not available", can't add wishes, and can't read its wishes
--   or media. The owner sees why and can ask for a review.
-- • Plans: every account is Free until its owner switches to Paid (subscriptions come later).
-- • Analytics and Finance: admin-only functions that return one-way codes (pg_…, ac_…),
--   never names, links, emails or photos.
-- ─────────────────────────────────────────────────────────────
alter table public.birthdays add column if not exists moderation text not null default 'ok';
alter table public.birthdays drop constraint if exists birthdays_moderation_check;
alter table public.birthdays add constraint birthdays_moderation_check check (moderation in ('ok', 'hidden'));
alter table public.birthdays add column if not exists moderation_reason text;
alter table public.birthdays add column if not exists moderation_note text;
alter table public.birthdays add column if not exists review_requested_at timestamptz;

create table if not exists public.page_reports (
  id uuid primary key default gen_random_uuid(),
  birthday_id uuid not null references public.birthdays(id) on delete cascade,
  reason text not null check (reason in ('wrong', 'inappropriate', 'privacy', 'other')),
  note text not null default '' check (char_length(note) <= 1000),
  email text not null default '' check (char_length(email) <= 200),
  visitor text not null,                 -- one-way code of the visitor's browser key
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  outcome text check (outcome in ('dismissed', 'hidden', 'deleted', 'restored'))
);
create index if not exists page_reports_open_idx on public.page_reports (birthday_id) where closed_at is null;
create index if not exists page_reports_visitor_idx on public.page_reports (birthday_id, visitor, created_at);
alter table public.page_reports enable row level security;   -- no policies: only the functions below
revoke all on table public.page_reports from anon, authenticated;

-- Account plans. No row means Free. Only the database (later: subscriptions) sets Paid.
create table if not exists public.account_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'paid')),
  paid_since timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.account_plans enable row level security;
revoke insert, update, delete on table public.account_plans from anon, authenticated;
drop policy if exists "plans own read" on public.account_plans;
create policy "plans own read" on public.account_plans for select to authenticated
  using (user_id = (select auth.uid()));

-- Messages to page owners (page hidden, restored or removed).
create table if not exists public.owner_notices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null default '',
  tone text not null default 'info' check (tone in ('info', 'warn', 'good')),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists owner_notices_owner_idx on public.owner_notices (owner_id, created_at desc);
alter table public.owner_notices enable row level security;
revoke insert, update, delete on table public.owner_notices from anon, authenticated;
drop policy if exists "notices own read" on public.owner_notices;
create policy "notices own read" on public.owner_notices for select to authenticated
  using (owner_id = (select auth.uid()) and read_at is null);

-- Is the page visible to the public?
create or replace function public.birthday_public(p_birthday_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select moderation = 'ok' from public.birthdays where id = p_birthday_id), false);
$$;
grant execute on function public.birthday_public(uuid) to anon, authenticated;

-- May an admin act on this page right now? Only while it's reported or awaiting review.
create or replace function public.admin_on(p_birthday_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() and (
    exists (select 1 from public.page_reports where birthday_id = p_birthday_id and closed_at is null)
    or exists (select 1 from public.birthdays where id = p_birthday_id and moderation = 'hidden' and review_requested_at is not null)
  );
$$;
revoke execute on function public.admin_on(uuid) from public, anon;
grant execute on function public.admin_on(uuid) to authenticated;

create or replace function public.can_manage_birthday(p_birthday_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    exists (select 1 from public.birthdays where id = p_birthday_id and owner_id = auth.uid())
    or public.admin_on(p_birthday_id)
  );
$$;

-- Birthdays: owners see and change their own; admins only pages they're acting on.
drop policy if exists "birthdays owner select" on public.birthdays;
drop policy if exists "birthdays owner insert" on public.birthdays;
drop policy if exists "birthdays owner update" on public.birthdays;
drop policy if exists "birthdays owner delete" on public.birthdays;
create policy "birthdays owner select" on public.birthdays for select to authenticated
  using (owner_id = (select auth.uid()) or public.admin_on(id));
create policy "birthdays owner insert" on public.birthdays for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "birthdays owner update" on public.birthdays for update to authenticated
  using (owner_id = (select auth.uid()) or public.admin_on(id))
  with check (owner_id = (select auth.uid()) or public.admin_on(id));
create policy "birthdays owner delete" on public.birthdays for delete to authenticated
  using (owner_id = (select auth.uid()) or public.admin_on(id));

-- The creator always owns a page; nobody can hand it over through the API.
-- Moderation fields change only through moderate_page / request_review.
create or replace function public.birthdays_owner_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;   -- SQL editor or migration
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid();
    new.moderation := 'ok'; new.moderation_reason := null; new.moderation_note := null; new.review_requested_at := null;
    if not public.is_admin()
       and (select count(*) from public.birthdays where owner_id = new.owner_id) >= 25 then
      raise exception 'You can have up to 25 birthday pages.' using errcode = 'P0001';
    end if;
  else
    new.owner_id := old.owner_id;
    if coalesce(current_setting('wishwell.moderating', true), '') <> 'on' then
      new.moderation := old.moderation; new.moderation_reason := old.moderation_reason;
      new.moderation_note := old.moderation_note; new.review_requested_at := old.review_requested_at;
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.birthdays_owner_guard() from public, anon, authenticated;

-- Hidden pages: no public wishes, media or new guest wishes.
drop policy if exists "wishes public read" on public.wishes;
create policy "wishes public read" on public.wishes for select to anon, authenticated
  using ((not hidden and public.birthday_revealed(birthday_id) and public.birthday_public(birthday_id))
         or public.can_manage_birthday(birthday_id));
drop policy if exists "wishes guest insert" on public.wishes;
create policy "wishes guest insert" on public.wishes for insert to anon, authenticated
  with check (not hidden and public.birthday_open_for_wishes(birthday_id) and public.birthday_public(birthday_id));
drop policy if exists "media public read" on public.media;
create policy "media public read" on public.media for select to anon, authenticated
  using (public.birthday_public(birthday_id) or public.can_manage_birthday(birthday_id));

-- Owners see only their own page owners' emails; admins see owners of pages they're acting on.
create or replace function public.birthday_owners()
returns table (birthday_id uuid, email text) language sql stable security definer set search_path = public as $$
  select b.id, u.email::text from public.birthdays b left join auth.users u on u.id = b.owner_id
  where public.admin_on(b.id);
$$;

-- Visitors' page data: hidden pages say so and nothing else (owners and acting admins see it all).
create or replace function public.get_birthday_page(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  with b as (
    select bd.*, (bd.celebrate_on::timestamp at time zone bd.timezone) as reveal_at
    from public.birthdays bd where bd.slug = lower(p_slug)
  )
  select case when b.moderation = 'hidden' and not public.can_manage_birthday(b.id)
    then jsonb_build_object('hidden', true)
    else jsonb_build_object(
      'birthday', to_jsonb(b) - 'reveal_at' - 'owner_id' - 'moderation_note' - 'review_requested_at',
      'reveal_at', b.reveal_at,
      'closes_at', b.reveal_at + interval '48 hours',
      'server_now', now(),
      'phase', case when now() < b.reveal_at then 'countdown'
                    when now() < b.reveal_at + interval '48 hours' then 'celebration'
                    else 'memories' end,
      'wish_count', (select count(*) from public.wishes w where w.birthday_id = b.id and not w.hidden)
    ) end
  from b;
$$;

-- Report a page. Returns 'ok', 'limit' (already reported today, or the page has 20 open reports).
create or replace function public.report_page(p_slug text, p_reason text, p_note text default '', p_email text default '', p_visitor text default '')
returns text language plpgsql volatile security definer set search_path = public as $$
declare bid uuid; v text;
begin
  select id into bid from public.birthdays where slug = lower(p_slug);
  if bid is null then raise exception 'Page not found' using errcode = 'P0002'; end if;
  if p_reason not in ('wrong', 'inappropriate', 'privacy', 'other') then
    raise exception 'Choose a reason' using errcode = '22023';
  end if;
  if char_length(coalesce(p_visitor, '')) < 16 or char_length(p_visitor) > 100 then
    raise exception 'Missing visitor key' using errcode = '22023';
  end if;
  if coalesce(p_email, '') <> '' and p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'That email doesn’t look right' using errcode = '22023';
  end if;
  v := encode(sha256(convert_to('wishwell-visitor:' || p_visitor, 'UTF8')), 'hex');
  if exists (select 1 from public.page_reports where birthday_id = bid and visitor = v and created_at > now() - interval '1 day')
     or (select count(*) from public.page_reports where birthday_id = bid and closed_at is null) >= 20 then
    return 'limit';
  end if;
  insert into public.page_reports (birthday_id, reason, note, email, visitor)
  values (bid, p_reason, left(trim(coalesce(p_note, '')), 1000), left(trim(coalesce(p_email, '')), 200), v);
  return 'ok';
end $$;
revoke execute on function public.report_page(text, text, text, text, text) from public;
grant execute on function public.report_page(text, text, text, text, text) to anon, authenticated;

-- "a…@gmail.com"
create or replace function public.mask_email(e text)
returns text language sql immutable set search_path = public as $$
  select case when coalesce(e, '') = '' then '' else left(e, 1) || '…@' || split_part(e, '@', 2) end;
$$;

-- The admin's queue: open reports and review requests.
create or replace function public.admin_reports()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'first_at' desc), '[]'::jsonb) from (
    select jsonb_build_object(
      'id', b.id, 'slug', b.slug,
      'name', b.first_name || case when b.last_name <> '' then ' ' || left(b.last_name, 1) || '.' else '' end,
      'owner', public.mask_email(u.email::text),
      'moderation', b.moderation, 'moderation_note', b.moderation_note,
      'review_requested_at', b.review_requested_at,
      'first_at', coalesce((select min(created_at) from public.page_reports r where r.birthday_id = b.id and r.closed_at is null), b.review_requested_at),
      'reports', coalesce((select jsonb_agg(jsonb_build_object('reason', r.reason, 'note', r.note, 'email', r.email, 'at', r.created_at) order by r.created_at desc)
                  from public.page_reports r where r.birthday_id = b.id and r.closed_at is null), '[]'::jsonb)
    ) as x
    from public.birthdays b left join auth.users u on u.id = b.owner_id
    where public.is_admin() and (
      exists (select 1 from public.page_reports r where r.birthday_id = b.id and r.closed_at is null)
      or (b.moderation = 'hidden' and b.review_requested_at is not null))
  ) q;
$$;
revoke execute on function public.admin_reports() from public, anon;
grant execute on function public.admin_reports() to authenticated;

-- Admin actions: dismiss · hide · restore · keep_hidden · delete. Each closes the open reports.
create or replace function public.moderate_page(p_birthday_id uuid, p_action text, p_note text default '')
returns text language plpgsql volatile security definer set search_path = public as $$
declare b public.birthdays; top_reason text; note text := rtrim(left(trim(coalesce(p_note, '')), 500), '. ');
  label text;
begin
  if not public.admin_on(p_birthday_id) then raise exception 'Not allowed' using errcode = '42501'; end if;
  select * into b from public.birthdays where id = p_birthday_id;
  select reason into top_reason from public.page_reports where birthday_id = b.id and closed_at is null
    group by reason order by count(*) desc, max(created_at) desc limit 1;
  label := case coalesce(top_reason, b.moderation_reason) when 'wrong' then 'wrong or outdated details'
    when 'inappropriate' then 'inappropriate content' when 'privacy' then 'a privacy request' else 'another reason' end;
  perform set_config('wishwell.moderating', 'on', true);
  if p_action = 'dismiss' then
    update public.page_reports set closed_at = now(), outcome = 'dismissed' where birthday_id = b.id and closed_at is null;
  elsif p_action = 'hide' then
    update public.birthdays set moderation = 'hidden', moderation_reason = coalesce(top_reason, 'other'),
      moderation_note = nullif(note, ''), review_requested_at = null where id = b.id;
    update public.page_reports set closed_at = now(), outcome = 'hidden' where birthday_id = b.id and closed_at is null;
    if b.owner_id is not null then
      insert into public.owner_notices (owner_id, title, body, tone) values (b.owner_id,
        b.first_name || '’s page is hidden while we review it',
        'It was reported for ' || label || '.' || case when note <> '' then ' Admin note: “' || note || '.”' else '' end
          || ' Fix it, then ask for a review from your dashboard.', 'warn');
    end if;
  elsif p_action = 'restore' then
    update public.birthdays set moderation = 'ok', moderation_reason = null, moderation_note = null, review_requested_at = null where id = b.id;
    update public.page_reports set closed_at = now(), outcome = 'restored' where birthday_id = b.id and closed_at is null;
    if b.owner_id is not null then
      insert into public.owner_notices (owner_id, title, body, tone) values (b.owner_id,
        b.first_name || '’s page is visible again', 'Thanks for the fix. Visitors can open the page and leave wishes again.', 'good');
    end if;
  elsif p_action = 'keep_hidden' then
    update public.birthdays set review_requested_at = null, moderation_note = coalesce(nullif(note, ''), moderation_note) where id = b.id;
    if b.owner_id is not null then
      insert into public.owner_notices (owner_id, title, body, tone) values (b.owner_id,
        b.first_name || '’s page is still hidden',
        'We reviewed it and it still needs a change.' || case when note <> '' then ' Admin note: “' || note || '.”' else '' end
          || ' Fix it, then ask for a review again.', 'warn');
    end if;
  elsif p_action = 'delete' then
    if b.owner_id is not null then
      insert into public.owner_notices (owner_id, title, body, tone) values (b.owner_id,
        b.first_name || '’s page was removed',
        'It was reported for ' || label || ' and removed after review.' || case when note <> '' then ' Admin note: “' || note || '.”' else '' end, 'warn');
    end if;
    update public.page_reports set closed_at = now(), outcome = 'deleted' where birthday_id = b.id and closed_at is null;
    delete from public.birthdays where id = b.id;
  else
    raise exception 'Unknown action' using errcode = '22023';
  end if;
  return p_action;
end $$;
revoke execute on function public.moderate_page(uuid, text, text) from public, anon;
grant execute on function public.moderate_page(uuid, text, text) to authenticated;

-- The owner of a hidden page asks for a review.
create or replace function public.request_review(p_birthday_id uuid)
returns text language plpgsql volatile security definer set search_path = public as $$
begin
  perform set_config('wishwell.moderating', 'on', true);
  update public.birthdays set review_requested_at = now()
   where id = p_birthday_id and owner_id = auth.uid() and moderation = 'hidden';
  if not found then raise exception 'Not allowed' using errcode = '42501'; end if;
  return 'ok';
end $$;
revoke execute on function public.request_review(uuid) from public, anon;
grant execute on function public.request_review(uuid) to authenticated;

create or replace function public.dismiss_notice(p_id uuid)
returns void language sql volatile security definer set search_path = public as $$
  update public.owner_notices set read_at = now() where id = p_id and owner_id = auth.uid();
$$;
revoke execute on function public.dismiss_notice(uuid) from public, anon;
grant execute on function public.dismiss_notice(uuid) to authenticated;

-- One-way codes for the admin views.
create or replace function public.anon_code(p_prefix text, p_id uuid)
returns text language sql immutable set search_path = public as $$
  select p_prefix || '_' || left(encode(sha256(convert_to('wishwell-' || p_prefix || ':' || p_id::text, 'UTF8')), 'hex'), 8);
$$;
revoke execute on function public.anon_code(text, uuid) from public, anon, authenticated;

-- Every page with what the admin views need (no names, links or owners).
create or replace function public.admin_page_facts()
returns table (id uuid, code text, account text, plan text, created_at timestamptz, phase text, theme text,
               wishes bigint, images bigint, videos bigint, open_reports bigint, hidden boolean)
language sql stable security definer set search_path = public as $$
  select b.id, public.anon_code('pg', b.id), case when b.owner_id is null then null else public.anon_code('ac', b.owner_id) end,
    coalesce(p.plan, 'free'), b.created_at,
    case when now() < r.at then 'countdown' when now() < r.at + interval '48 hours' then 'celebration' else 'memories' end,
    b.theme,
    (select count(*) from public.wishes w where w.birthday_id = b.id),
    (select count(*) from public.media m where m.birthday_id = b.id and m.kind = 'image'),
    (select count(*) from public.media m where m.birthday_id = b.id and m.kind = 'video'),
    (select count(*) from public.page_reports x where x.birthday_id = b.id and x.closed_at is null),
    b.moderation = 'hidden'
  from public.birthdays b
  cross join lateral (select (b.celebrate_on::timestamp at time zone b.timezone) as at) r
  left join public.account_plans p on p.user_id = b.owner_id;
$$;
revoke execute on function public.admin_page_facts() from public, anon, authenticated;

-- Time buckets for a range: 30 days → days, 90 days → weeks, otherwise months.
create or replace function public.admin_buckets(p_days int)
returns table (bucket timestamptz, unit text) language sql stable set search_path = public as $$
  with u as (select case when p_days <= 31 then 'day' when p_days <= 93 then 'week' else 'month' end as unit),
  s as (select coalesce(least(now() - make_interval(days => p_days), now()), now()) as start)
  select g, u.unit from u, s,
    generate_series(date_trunc(u.unit, s.start), date_trunc(u.unit, now()), ('1 ' || u.unit)::interval) g;
$$;
revoke execute on function public.admin_buckets(int) from public, anon, authenticated;

-- Overview tab. p_days null = all time.
create or replace function public.admin_analytics(p_days int default 365)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare since timestamptz; days int; res jsonb;
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  since := case when p_days is null then (select least(coalesce(min(created_at), now()), now()) from auth.users) else now() - make_interval(days => p_days) end;
  days := greatest(1, ceil(extract(epoch from now() - since) / 86400)::int);
  with f as (select * from public.admin_page_facts()),
  acc as (select u.id, u.created_at, coalesce(p.plan, 'free') plan, coalesce(p.paid_since, u.created_at) paid_at
          from auth.users u left join public.account_plans p on p.user_id = u.id),
  bk as (select * from public.admin_buckets(days))
  select jsonb_build_object(
    'unit', (select unit from bk limit 1),
    'totals', jsonb_build_object(
      'pages', (select count(*) from f where created_at >= since),
      'pages_new_bucket', (select count(*) from f where created_at >= (select max(bucket) from bk)),
      'accounts', (select count(*) from acc),
      'free', (select count(*) from acc where plan = 'free'),
      'paid', (select count(*) from acc where plan = 'paid'),
      'accounts_new_bucket', (select count(*) from acc where created_at >= (select max(bucket) from bk)),
      'wishes', (select count(*) from public.wishes where created_at >= since),
      'open_reports', (select count(distinct birthday_id) from public.page_reports where closed_at is null)
        + (select count(*) from public.birthdays where moderation = 'hidden' and review_requested_at is not null
           and not exists (select 1 from public.page_reports r where r.birthday_id = birthdays.id and r.closed_at is null))),
    'now', jsonb_build_object(
      'countdown', (select count(*) from f where phase = 'countdown' and not hidden),
      'celebration', (select count(*) from f where phase = 'celebration' and not hidden),
      'memories', (select count(*) from f where phase = 'memories' and not hidden),
      'hidden', (select count(*) from f where hidden)),
    'pages_series', (select jsonb_agg(jsonb_build_object('t', bucket,
        'n', (select count(*) from f where date_trunc(bk.unit, f.created_at) = bk.bucket)) order by bucket) from bk),
    'accounts_series', (select jsonb_agg(jsonb_build_object('t', bucket,
        'free', (select count(*) from acc where acc.created_at < bk.bucket + ('1 ' || bk.unit)::interval)
              - (select count(*) from acc where plan = 'paid' and paid_at < bk.bucket + ('1 ' || bk.unit)::interval),
        'paid', (select count(*) from acc where plan = 'paid' and paid_at < bk.bucket + ('1 ' || bk.unit)::interval)) order by bucket) from bk),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'account', account, 'created', created_at, 'phase', phase, 'theme', theme,
        'plan', plan, 'wishes', wishes, 'images', images, 'videos', videos, 'reports', open_reports, 'hidden', hidden) order by created_at desc)
        from (select * from f order by created_at desc limit 2000) r), '[]'::jsonb)
  ) into res;
  return res;
end $$;
revoke execute on function public.admin_analytics(int) from public, anon;
grant execute on function public.admin_analytics(int) to authenticated;

-- Finance tab: pages and accounts by plan. Revenue comes with subscriptions (later).
create or replace function public.admin_finance(p_days int default 365)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare since timestamptz; days int; res jsonb;
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  since := case when p_days is null then (select least(coalesce(min(created_at), now()), now()) from auth.users) else now() - make_interval(days => p_days) end;
  days := greatest(1, ceil(extract(epoch from now() - since) / 86400)::int);
  with f as (select * from public.admin_page_facts()),
  acc as (select u.id, u.created_at, coalesce(p.plan, 'free') plan, p.paid_since
          from auth.users u left join public.account_plans p on p.user_id = u.id),
  bk as (select * from public.admin_buckets(days))
  select jsonb_build_object(
    'unit', (select unit from bk limit 1),
    'revenue', null,
    'accounts', (select count(*) from acc),
    'paid_accounts', (select count(*) from acc where plan = 'paid'),
    'paid_new', (select count(*) from acc where plan = 'paid' and paid_since >= since),
    'pages', jsonb_build_object(
      'paid', (select count(*) from f where plan = 'paid'),
      'free', (select count(*) from f where plan = 'free'),
      'paid_live', (select count(*) from f where plan = 'paid' and phase <> 'memories' and not hidden),
      'free_live', (select count(*) from f where plan = 'free' and phase <> 'memories' and not hidden)),
    'series', (select jsonb_agg(jsonb_build_object('t', bucket,
        'paid', (select count(*) from f where plan = 'paid' and date_trunc(bk.unit, f.created_at) = bk.bucket),
        'free', (select count(*) from f where plan = 'free' and date_trunc(bk.unit, f.created_at) = bk.bucket)) order by bucket) from bk),
    'paying', coalesce((select jsonb_agg(x order by (x->>'pages')::int desc, x->>'since') from (
        select jsonb_build_object('code', public.anon_code('ac', a.id), 'since', a.paid_since,
          'pages', (select count(*) from public.birthdays b where b.owner_id = a.id),
          'live', (select count(*) from f join public.birthdays b on b.id = f.id where b.owner_id = a.id and f.phase <> 'memories' and not f.hidden)) x
        from acc a where a.plan = 'paid' limit 200) q), '[]'::jsonb),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'account', account, 'plan', plan, 'created', created_at,
        'phase', phase, 'wishes', wishes, 'images', images, 'videos', videos, 'hidden', hidden) order by created_at desc)
        from (select * from f order by (plan = 'paid') desc, created_at desc limit 300) r), '[]'::jsonb)
  ) into res;
  return res;
end $$;
revoke execute on function public.admin_finance(int) from public, anon;
grant execute on function public.admin_finance(int) to authenticated;

-- ─────────────────────────────────────────────────────────────
-- v0.16.0 · Admin: every account and every page.
-- • admin_accounts(): all accounts (one-way codes, no emails or names) with all their pages.
-- • admin_analytics(): the pages table lists every page (not only the time range) with its account code.
-- ─────────────────────────────────────────────────────────────
create or replace function public.admin_accounts()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare res jsonb;
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  with f as (select * from public.admin_page_facts()),
  pg as (select b.owner_id, f.* from f join public.birthdays b on b.id = f.id)
  select coalesce(jsonb_agg(a order by (a->>'joined') desc), '[]'::jsonb) into res from (
    select jsonb_build_object(
      'code', public.anon_code('ac', u.id),
      'joined', u.created_at,
      'last_seen', u.last_sign_in_at,
      'verified', u.email_confirmed_at is not null,
      'via', coalesce(u.raw_app_meta_data->>'provider', 'email'),
      'plan', coalesce(p.plan, 'free'),
      'admin', exists (select 1 from public.admins ad where lower(ad.email) = lower(u.email)),
      'pages', coalesce((select jsonb_agg(jsonb_build_object('code', x.code, 'created', x.created_at, 'phase', x.phase, 'theme', x.theme,
                 'wishes', x.wishes, 'images', x.images, 'videos', x.videos, 'reports', x.open_reports, 'hidden', x.hidden) order by x.created_at desc)
               from pg x where x.owner_id = u.id), '[]'::jsonb)
    ) as a
    from auth.users u left join public.account_plans p on p.user_id = u.id
  ) q;
  -- Pages whose owner was deleted.
  res := res || coalesce((select jsonb_build_array(jsonb_build_object('code', 'no_account', 'joined', null, 'last_seen', null, 'verified', false,
      'via', '', 'plan', 'free', 'admin', false,
      'pages', jsonb_agg(jsonb_build_object('code', x.code, 'created', x.created_at, 'phase', x.phase, 'theme', x.theme,
          'wishes', x.wishes, 'images', x.images, 'videos', x.videos, 'reports', x.open_reports, 'hidden', x.hidden) order by x.created_at desc)))
    from (select f.* from public.admin_page_facts() f join public.birthdays b on b.id = f.id where b.owner_id is null) x
    having count(*) > 0), '[]'::jsonb);
  return res;
end $$;
revoke execute on function public.admin_accounts() from public, anon;
grant execute on function public.admin_accounts() to authenticated;

-- ─────────────────────────────────────────────────────────────
-- v0.17.0 · Calendar, Alerts and reminders (built on dev first)
-- Everything here is new: nothing changes how today's pages behave.
-- ─────────────────────────────────────────────────────────────

-- Friends' and family birthdays you save, with your own reminder schedule for each (null = account default).
create table if not exists public.saved_birthdays (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  first_name text not null check (length(btrim(first_name)) between 1 and 60),
  last_name text not null default '' check (length(last_name) <= 60),
  birth_month int not null check (birth_month between 1 and 12),
  birth_day int not null check (birth_day between 1 and 31),
  birth_year int check (birth_year between 1900 and 2100),
  relation text not null default '' check (length(relation) <= 40),
  remind_days int[] check (remind_days is null or remind_days <@ array[30, 10, 5, 1, 0]),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists saved_birthdays_owner_idx on public.saved_birthdays (owner_id, birth_month, birth_day);
create unique index if not exists saved_birthdays_once on public.saved_birthdays (owner_id, lower(first_name), lower(last_name), birth_month, birth_day);
alter table public.saved_birthdays enable row level security;
revoke all on table public.saved_birthdays from anon;
grant select, insert, update, delete on table public.saved_birthdays to authenticated;
drop policy if exists "saved own" on public.saved_birthdays;
create policy "saved own" on public.saved_birthdays for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Account-wide notification defaults (Account › Notifications). No row = the defaults below.
create table if not exists public.notification_prefs (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  remind_days int[] not null default '{30,10,5}' check (remind_days <@ array[30, 10, 5, 1, 0]),
  wishes text not null default 'daily' check (wishes in ('instant', 'daily', 'off')),
  channels text[] not null default '{app,email}' check (channels <@ array['app', 'email', 'calendar']),
  send_hour int not null default 9 check (send_hour between 0 and 23),
  timezone text not null default 'UTC',
  updated_at timestamptz not null default now()
);
alter table public.notification_prefs enable row level security;
revoke all on table public.notification_prefs from anon;
grant select, insert, update, delete on table public.notification_prefs to authenticated;
drop policy if exists "prefs own" on public.notification_prefs;
create policy "prefs own" on public.notification_prefs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Per-page schedule (Alerts › Per page). Null columns = use the account default.
create table if not exists public.page_alert_prefs (
  birthday_id uuid primary key references public.birthdays(id) on delete cascade,
  remind_days int[] check (remind_days is null or remind_days <@ array[30, 10, 5, 1, 0]),
  wishes text check (wishes in ('instant', 'daily', 'off')),
  updated_at timestamptz not null default now()
);
alter table public.page_alert_prefs enable row level security;
revoke all on table public.page_alert_prefs from anon;
grant select, insert, update, delete on table public.page_alert_prefs to authenticated;
drop policy if exists "page prefs owner" on public.page_alert_prefs;
create policy "page prefs owner" on public.page_alert_prefs for all to authenticated
  using (exists (select 1 from public.birthdays b where b.id = birthday_id and b.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.birthdays b where b.id = birthday_id and b.owner_id = (select auth.uid())));

-- Guests' "Remind me" (browser notifications, no login): one when wishes open, one when Memories begin.
-- Only the functions below and the server job touch it.
create table if not exists public.guest_reminders (
  id uuid primary key default gen_random_uuid(),
  birthday_id uuid not null references public.birthdays(id) on delete cascade,
  endpoint text not null check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  created_at timestamptz not null default now(),
  sent_open_at timestamptz,
  sent_memories_at timestamptz,
  unique (birthday_id, endpoint)
);
alter table public.guest_reminders enable row level security;   -- no policies: functions only
revoke all on table public.guest_reminders from anon, authenticated;

create or replace function public.remind_me(p_slug text, p_endpoint text, p_p256dh text, p_auth text)
returns text language plpgsql volatile security definer set search_path = public as $$
declare bid uuid; ends timestamptz;
begin
  select b.id, (b.celebrate_on::timestamp at time zone b.timezone) + interval '48 hours' into bid, ends
  from public.birthdays b where b.slug = lower(p_slug) and b.moderation <> 'hidden';
  if bid is null then return 'missing'; end if;
  if now() >= ends then return 'closed'; end if;   -- Memories already began: nothing left to remind about
  if (select count(*) from public.guest_reminders where birthday_id = bid) >= 2000 then return 'limit'; end if;
  insert into public.guest_reminders (birthday_id, endpoint, p256dh, auth) values (bid, p_endpoint, p_p256dh, p_auth)
  on conflict (birthday_id, endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth;
  return 'ok';
end $$;
revoke execute on function public.remind_me(text, text, text, text) from public;
grant execute on function public.remind_me(text, text, text, text) to anon, authenticated;

create or replace function public.forget_me(p_slug text, p_endpoint text)
returns void language sql volatile security definer set search_path = public as $$
  delete from public.guest_reminders g using public.birthdays b
  where g.birthday_id = b.id and b.slug = lower(p_slug) and g.endpoint = p_endpoint;
$$;
revoke execute on function public.forget_me(text, text) from public;
grant execute on function public.forget_me(text, text) to anon, authenticated;

-- What the reminder job has already sent, so a re-run never sends twice. Server job only.
create table if not exists public.reminder_log (
  kind text not null,
  ref text not null,
  sent_on date not null,
  created_at timestamptz not null default now(),
  primary key (kind, ref, sent_on)
);
alter table public.reminder_log enable row level security;
revoke all on table public.reminder_log from anon, authenticated;
-- ---------------------------------------------------------------------------
-- v0.17.0-dev.9 · Guest views per page
--   Each phone or computer counts once per page, private browsing included.
--   A device is matched by EITHER key:
--     local_key = a random id kept in that browser (survives network changes)
--     device    = the browser's stable traits + network address (private and
--                 normal windows on the same device share these)
--   Both are stored only as one-way hashes, salted with the page id, so a
--   device can't be followed from one page to another. Nobody can read this
--   table directly: owners get counts from my_page_views(), never rows.
-- ---------------------------------------------------------------------------
create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  birthday_id uuid not null references public.birthdays(id) on delete cascade,
  device text not null,
  local_key text,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  visits int not null default 1
);
create index if not exists page_views_device on public.page_views (birthday_id, device);
create index if not exists page_views_local on public.page_views (birthday_id, local_key);
create index if not exists page_views_first on public.page_views (birthday_id, first_at);
alter table public.page_views enable row level security;
revoke all on public.page_views from public, anon, authenticated;

-- A guest opened a page. p_traits and p_local are SHA-256 hex digests made in the browser.
-- Returns: counted (new device) | seen (same device again) | owner | skip
create or replace function public.record_view(p_slug text, p_traits text, p_local text default null)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare
  b public.birthdays%rowtype;
  ip text;
  d text;
  l text;
  hit bigint;
begin
  if p_traits !~ '^[0-9a-f]{64}$' or (p_local is not null and p_local !~ '^[0-9a-f]{64}$') then return 'skip'; end if;
  select * into b from public.birthdays where slug = lower(p_slug);
  if not found or b.moderation = 'hidden' then return 'skip'; end if;
  ip := split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1);
  -- Daily active users (#86): signed in counts as an account user, otherwise a guest by this browser's one-way key.
  if auth.uid() is not null then perform public.note_activity('account', auth.uid()::text);
  else perform public.note_activity('guest', coalesce(p_local, p_traits || '|' || trim(ip))); end if;
  if auth.uid() is not null and auth.uid() = b.owner_id then return 'owner'; end if;
  ip := split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1);
  d := encode(digest(b.id::text || '|' || p_traits || '|' || trim(ip), 'sha256'), 'hex');
  l := case when p_local is null then null else encode(digest(b.id::text || '|' || p_local, 'sha256'), 'hex') end;

  select id into hit from public.page_views
    where birthday_id = b.id and (device = d or (l is not null and local_key = l))
    order by first_at limit 1;
  if hit is not null then
    update public.page_views set
      visits = visits + case when last_at < now() - interval '30 minutes' then 1 else 0 end,
      last_at = now(), device = d, local_key = coalesce(local_key, l)
      where id = hit;
    return 'seen';
  end if;
  -- Guard against a script inflating the count: at most 5,000 devices a page, 300 new a day.
  if (select count(*) from public.page_views where birthday_id = b.id) >= 5000
     or (select count(*) from public.page_views where birthday_id = b.id and first_at > now() - interval '1 day') >= 300 then
    return 'skip';
  end if;
  insert into public.page_views (birthday_id, device, local_key) values (b.id, d, l);
  return 'counted';
end $$;
revoke execute on function public.record_view(text, text, text) from public;
grant execute on function public.record_view(text, text, text) to anon, authenticated;

-- Counts for the signed-in owner's pages: guests, new today and new per day for the last 7 days
-- (days in each page's own time zone, oldest first, today last).
create or replace function public.my_page_views()
returns table (birthday_id uuid, guests int, today int, days int[])
language sql stable security definer set search_path = public as $$
  with mine as (
    select id, coalesce(nullif(timezone, ''), 'Africa/Johannesburg') as tz
    from public.birthdays where owner_id = auth.uid()
  )
  select m.id,
    (select count(*)::int from public.page_views v where v.birthday_id = m.id),
    (select count(*)::int from public.page_views v where v.birthday_id = m.id
       and (v.first_at at time zone m.tz)::date = (now() at time zone m.tz)::date),
    array(select (select count(*)::int from public.page_views v where v.birthday_id = m.id
                    and (v.first_at at time zone m.tz)::date = (now() at time zone m.tz)::date - g)
          from generate_series(6, 0, -1) g)
  from mine m;
$$;
revoke execute on function public.my_page_views() from public, anon;
grant execute on function public.my_page_views() to authenticated;
-- ---------------------------------------------------------------------------
-- v0.17.0-dev.10 · Owners' notifications on their devices (web push)
--   One row per browser that said yes. Written only through push_on / push_off,
--   so an endpoint moves to whoever signs in on that browser. Owners can list
--   their own; the daily job reads them with the service role.
-- ---------------------------------------------------------------------------
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and length(endpoint) < 1000),
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon, authenticated;
grant select on public.push_subscriptions to authenticated;
drop policy if exists "own push subscriptions" on public.push_subscriptions;
create policy "own push subscriptions" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());

create or replace function public.push_on(p_endpoint text, p_p256dh text, p_auth text)
returns text language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return 'signin'; end if;
  if (select count(*) from public.push_subscriptions where user_id = auth.uid() and endpoint <> p_endpoint) >= 20 then return 'limit'; end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values (auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  return 'ok';
end $$;
revoke execute on function public.push_on(text, text, text) from public, anon;
grant execute on function public.push_on(text, text, text) to authenticated;

create or replace function public.push_off(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
$$;
revoke execute on function public.push_off(text) from public, anon;
grant execute on function public.push_off(text) to authenticated;

-- ---------------------------------------------------------------------------
-- v0.18.0-dev.5 · Owners can hide photos and videos (wishes already have `hidden`)
--   Hidden media stays for the owner (and admins acting on reports) but leaves the
--   public page, balloons, slideshow and Memories. Delete still removes it for good.
-- ---------------------------------------------------------------------------
alter table public.media add column if not exists hidden boolean not null default false;
drop policy if exists "media public read" on public.media;
create policy "media public read" on public.media for select to anon, authenticated
  using ((public.birthday_public(birthday_id) and not hidden) or public.can_manage_birthday(birthday_id));

-- ---------------------------------------------------------------------------
-- v0.19.0-dev.1 · Page transfer with a magic link (board 29)
--   The owner types the new owner's email and gets a one-use link, shown only in
--   the app (never emailed or texted). It works only for that email, on a verified
--   account, for 24 hours. Only a SHA-256 hash of the link's secret is stored.
--   On accept, the page moves with everything on it. The old owner either keeps a
--   view-only copy (page_viewers) or lets it go, and can undo for 24 hours.
--   Hidden or reported pages can't be transferred. Nobody reads these tables
--   directly: everything goes through the functions below.
-- ---------------------------------------------------------------------------
create table if not exists public.page_transfers (
  id uuid primary key default gen_random_uuid(),
  birthday_id uuid not null references public.birthdays(id) on delete cascade,
  from_owner uuid references auth.users(id) on delete set null,
  to_email text not null check (char_length(to_email) between 3 and 254),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  keep_copy boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'cancelled', 'accepted', 'undone')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  to_owner uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  undo_until timestamptz,
  undone_at timestamptz
);
create unique index if not exists page_transfers_one_pending on public.page_transfers (birthday_id) where status = 'pending';
create index if not exists page_transfers_from_idx on public.page_transfers (from_owner, created_at desc);
alter table public.page_transfers enable row level security;
revoke all on table public.page_transfers from anon, authenticated;

-- Pages you gave away but kept to watch: view only, like a guest.
create table if not exists public.page_viewers (
  birthday_id uuid not null references public.birthdays(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (birthday_id, user_id)
);
create index if not exists page_viewers_user_idx on public.page_viewers (user_id);
alter table public.page_viewers enable row level security;
revoke insert, update, delete on table public.page_viewers from anon, authenticated;
drop policy if exists "viewers own read" on public.page_viewers;
create policy "viewers own read" on public.page_viewers for select to authenticated
  using (user_id = (select auth.uid()));

-- The owner guard keeps owner_id fixed, except inside a transfer below.
create or replace function public.birthdays_owner_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;   -- SQL editor or migration
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid();
    new.moderation := 'ok'; new.moderation_reason := null; new.moderation_note := null; new.review_requested_at := null;
    if not public.is_admin()
       and (select count(*) from public.birthdays where owner_id = new.owner_id) >= 25 then
      raise exception 'You can have up to 25 birthday pages.' using errcode = 'P0001';
    end if;
  else
    if coalesce(current_setting('wishwell.transferring', true), '') <> 'on' then
      new.owner_id := old.owner_id;
    end if;
    if coalesce(current_setting('wishwell.moderating', true), '') <> 'on' then
      new.moderation := old.moderation; new.moderation_reason := old.moderation_reason;
      new.moderation_note := old.moderation_note; new.review_requested_at := old.review_requested_at;
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.birthdays_owner_guard() from public, anon, authenticated;

-- The signed-in account's email, only if verified.
create or replace function public.my_verified_email()
returns text language sql stable security definer set search_path = public as $$
  select lower(email::text) from auth.users where id = auth.uid() and email_confirmed_at is not null;
$$;
revoke execute on function public.my_verified_email() from public, anon, authenticated;

-- "Tumi" from the account's name, or "Someone".
create or replace function public.first_name_of(p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(split_part(trim(coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', '')), ' ', 1), ''), 'Someone')
  from auth.users where id = p_user;
$$;
revoke execute on function public.first_name_of(uuid) from public, anon, authenticated;

-- Can this page be handed over right now? Returns null if yes, or the reason.
create or replace function public.transfer_blocked(p_birthday_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when b.id is null then 'missing'
    when b.moderation <> 'ok' then 'hidden'
    when exists (select 1 from public.page_reports r where r.birthday_id = b.id and r.closed_at is null) then 'reported'
    when exists (select 1 from public.page_transfers t where t.birthday_id = b.id and t.status = 'accepted' and t.undo_until > now()) then 'undo_window'
    else null end
  from (select 1) one left join public.birthdays b on b.id = p_birthday_id;
$$;
revoke execute on function public.transfer_blocked(uuid) from public, anon, authenticated;

-- Owner: create a link. Replaces any pending one. Returns { token, expires_at }.
-- The token is returned once and only its hash is kept.
create or replace function public.create_page_transfer(p_birthday_id uuid, p_email text, p_keep_copy boolean default true)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_token text;
  v_why text;
  v_row public.page_transfers;
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.birthdays where id = p_birthday_id and owner_id = auth.uid()) then
    raise exception 'Only the page owner can transfer it.' using errcode = 'P0001';
  end if;
  v_why := public.transfer_blocked(p_birthday_id);
  if v_why = 'hidden' or v_why = 'reported' then raise exception 'A hidden or reported page can''t be transferred.' using errcode = 'P0001'; end if;
  if v_why = 'undo_window' then raise exception 'This page was just transferred. Try again after the 24-hour undo window.' using errcode = 'P0001'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then
    raise exception 'Enter a valid email address.' using errcode = 'P0001';
  end if;
  if v_email = (select lower(email::text) from auth.users where id = auth.uid()) then
    raise exception 'That''s your own email. Enter the new owner''s.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.page_transfers where birthday_id = p_birthday_id and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'Too many transfer links today. Try again tomorrow.' using errcode = 'P0001';
  end if;
  update public.page_transfers set status = 'cancelled' where birthday_id = p_birthday_id and status = 'pending';
  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.page_transfers (birthday_id, from_owner, to_email, token_hash, keep_copy)
  values (p_birthday_id, auth.uid(), v_email, encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), coalesce(p_keep_copy, true))
  returning * into v_row;
  return jsonb_build_object('token', v_token, 'expires_at', v_row.expires_at, 'to_email', v_row.to_email, 'keep_copy', v_row.keep_copy);
end $$;
revoke execute on function public.create_page_transfer(uuid, text, boolean) from public, anon;
grant execute on function public.create_page_transfer(uuid, text, boolean) to authenticated;

-- Owner: cancel the pending link.
create or replace function public.cancel_page_transfer(p_birthday_id uuid)
returns void language sql volatile security definer set search_path = public as $$
  update public.page_transfers t set status = 'cancelled'
  where t.birthday_id = p_birthday_id and t.status = 'pending' and t.from_owner = auth.uid()
    and exists (select 1 from public.birthdays b where b.id = t.birthday_id and b.owner_id = auth.uid());
$$;
revoke execute on function public.cancel_page_transfer(uuid) from public, anon;
grant execute on function public.cancel_page_transfer(uuid) to authenticated;

-- New owner: what does this link offer me? Never reveals the page to the wrong account.
-- state: signin | invalid | expired | used | cancelled | wrong_account | unverified | own | blocked | ok
create or replace function public.peek_page_transfer(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  t public.page_transfers;
  b public.birthdays;
  v_me text;
  v_mask text;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{64}$' then return jsonb_build_object('state', 'invalid'); end if;
  select * into t from public.page_transfers where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  if not found then return jsonb_build_object('state', 'invalid'); end if;
  v_mask := left(t.to_email, 1) || '•••@' || split_part(t.to_email, '@', 2);
  if auth.uid() is null then return jsonb_build_object('state', 'signin', 'to', v_mask); end if;
  if t.status = 'accepted' or t.status = 'undone' then
    return jsonb_build_object('state', 'used', 'to', v_mask, 'mine', t.to_owner = auth.uid(),
      'slug', case when t.to_owner = auth.uid() then (select slug from public.birthdays where id = t.birthday_id) end);
  end if;
  if t.status = 'cancelled' then return jsonb_build_object('state', 'cancelled', 'to', v_mask); end if;
  if t.expires_at <= now() then return jsonb_build_object('state', 'expired', 'to', v_mask); end if;
  if t.from_owner = auth.uid() then return jsonb_build_object('state', 'own', 'to', v_mask); end if;
  v_me := (select lower(email::text) from auth.users where id = auth.uid());
  if v_me is distinct from t.to_email then
    return jsonb_build_object('state', 'wrong_account', 'to', v_mask, 'me', v_me);
  end if;
  if public.my_verified_email() is null then return jsonb_build_object('state', 'unverified', 'to', v_mask); end if;
  if public.transfer_blocked(t.birthday_id) is not null then return jsonb_build_object('state', 'blocked', 'to', v_mask); end if;
  select * into b from public.birthdays where id = t.birthday_id;
  return jsonb_build_object('state', 'ok', 'to', v_mask, 'from', public.first_name_of(t.from_owner),
    'keep_copy', t.keep_copy, 'expires_at', t.expires_at,
    'page', jsonb_build_object('first_name', b.first_name, 'last_name', b.last_name, 'celebrate_on', b.celebrate_on,
      'theme', b.theme, 'slug', b.slug,
      'wishes', (select count(*) from public.wishes w where w.birthday_id = b.id),
      'media', (select count(*) from public.media m where m.birthday_id = b.id)));
end $$;
revoke execute on function public.peek_page_transfer(text) from public, anon;
grant execute on function public.peek_page_transfer(text) to authenticated;

-- New owner: accept. Moves the page and everything on it. Returns { slug }.
create or replace function public.accept_page_transfer(p_token text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  t public.page_transfers;
  b public.birthdays;
  v_me text := public.my_verified_email();
  v_from text;
  v_to text;
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = 'P0001'; end if;
  if coalesce(p_token, '') !~ '^[0-9a-f]{64}$' then raise exception 'This link isn''t valid.' using errcode = 'P0001'; end if;
  select * into t from public.page_transfers
   where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') for update;
  if not found then raise exception 'This link isn''t valid.' using errcode = 'P0001'; end if;
  if t.status <> 'pending' then raise exception 'This link has already been used or cancelled.' using errcode = 'P0001'; end if;
  if t.expires_at <= now() then raise exception 'This link has expired. Ask for a new one.' using errcode = 'P0001'; end if;
  if v_me is null or v_me <> t.to_email then raise exception 'This link isn''t for this account.' using errcode = 'P0001'; end if;
  if public.transfer_blocked(t.birthday_id) is not null then raise exception 'This page can''t be transferred right now.' using errcode = 'P0001'; end if;
  select * into b from public.birthdays where id = t.birthday_id for update;
  if b.owner_id is distinct from t.from_owner then raise exception 'This page has changed hands. Ask for a new link.' using errcode = 'P0001'; end if;
  if (select count(*) from public.birthdays where owner_id = auth.uid()) >= 25 and not public.is_admin() then
    raise exception 'You can have up to 25 birthday pages.' using errcode = 'P0001';
  end if;

  perform set_config('wishwell.transferring', 'on', true);
  update public.birthdays set owner_id = auth.uid(), updated_at = now() where id = b.id;
  perform set_config('wishwell.transferring', 'off', true);

  delete from public.page_viewers where birthday_id = b.id and user_id = auth.uid();
  if t.keep_copy and t.from_owner is not null then
    insert into public.page_viewers (birthday_id, user_id) values (b.id, t.from_owner) on conflict do nothing;
  end if;
  update public.page_transfers set status = 'accepted', to_owner = auth.uid(), accepted_at = now(),
    undo_until = now() + interval '24 hours' where id = t.id;

  v_from := public.first_name_of(t.from_owner);
  v_to := public.first_name_of(auth.uid());
  insert into public.owner_notices (owner_id, title, body, tone) values
    (auth.uid(), b.first_name || '’s page is yours now', v_from || ' transferred it to you with every photo, video and wish. The guest link stays the same.', 'good');
  if t.from_owner is not null then
    insert into public.owner_notices (owner_id, title, body, tone) values
      (t.from_owner, b.first_name || '’s page was transferred', v_to || ' accepted it. ' ||
        case when t.keep_copy then 'You keep it view only. ' else '' end || 'You can undo this from Home for 24 hours.', 'info');
  end if;
  return jsonb_build_object('slug', b.slug, 'first_name', b.first_name);
end $$;
revoke execute on function public.accept_page_transfer(text) from public, anon;
grant execute on function public.accept_page_transfer(text) to authenticated;

-- Old owner: undo within 24 hours. Full ownership comes back; the new owner keeps it view only.
create or replace function public.undo_page_transfer(p_transfer_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  t public.page_transfers;
  b public.birthdays;
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = 'P0001'; end if;
  select * into t from public.page_transfers where id = p_transfer_id and from_owner = auth.uid() for update;
  if not found or t.status <> 'accepted' then raise exception 'There''s nothing to undo.' using errcode = 'P0001'; end if;
  if t.undo_until <= now() then raise exception 'The 24 hours to undo have passed.' using errcode = 'P0001'; end if;
  select * into b from public.birthdays where id = t.birthday_id for update;
  if b.owner_id is distinct from t.to_owner then raise exception 'This page has changed hands since.' using errcode = 'P0001'; end if;

  perform set_config('wishwell.transferring', 'on', true);
  update public.birthdays set owner_id = auth.uid(), updated_at = now() where id = b.id;
  perform set_config('wishwell.transferring', 'off', true);

  delete from public.page_viewers where birthday_id = b.id and user_id = auth.uid();
  if t.to_owner is not null then
    insert into public.page_viewers (birthday_id, user_id) values (b.id, t.to_owner) on conflict do nothing;
    insert into public.owner_notices (owner_id, title, body, tone) values
      (t.to_owner, b.first_name || '’s page went back', public.first_name_of(auth.uid()) || ' undid the transfer. You can still view the page.', 'info');
  end if;
  update public.page_transfers set status = 'undone', undone_at = now() where id = t.id;
  return jsonb_build_object('slug', b.slug);
end $$;
revoke execute on function public.undo_page_transfer(uuid) from public, anon;
grant execute on function public.undo_page_transfer(uuid) to authenticated;

-- Your transfers: pending links you made and transfers you can still undo.
create or replace function public.my_transfers()
returns table (id uuid, birthday_id uuid, first_name text, last_name text, to_email text, keep_copy boolean,
               status text, expires_at timestamptz, undo_until timestamptz)
language sql stable security definer set search_path = public as $$
  select t.id, t.birthday_id, b.first_name, b.last_name, t.to_email, t.keep_copy,
         case when t.status = 'pending' then 'pending' else 'accepted' end, t.expires_at, t.undo_until
  from public.page_transfers t join public.birthdays b on b.id = t.birthday_id
  where t.from_owner = auth.uid()
    and ((t.status = 'pending' and t.expires_at > now()) or (t.status = 'accepted' and t.undo_until > now()))
  order by t.created_at desc;
$$;
revoke execute on function public.my_transfers() from public, anon;
grant execute on function public.my_transfers() to authenticated;

-- Pages you can view only (you gave them away and kept a copy), with counts for Home.
create or replace function public.my_view_pages()
returns table (id uuid, slug text, first_name text, last_name text, birth_date date, celebrate_on date, timezone text,
               theme text, tagline text, created_at timestamptz, owner_name text, wish_count bigint, media_count bigint)
language sql stable security definer set search_path = public as $$
  select b.id, b.slug, b.first_name, b.last_name, b.birth_date, b.celebrate_on, b.timezone, b.theme, b.tagline, b.created_at,
         public.first_name_of(b.owner_id),
         (select count(*) from public.wishes w where w.birthday_id = b.id and not w.hidden),
         (select count(*) from public.media m where m.birthday_id = b.id and not m.hidden)
  from public.page_viewers v join public.birthdays b on b.id = v.birthday_id
  where v.user_id = auth.uid() and b.owner_id is distinct from auth.uid() and b.moderation = 'ok';
$$;
revoke execute on function public.my_view_pages() from public, anon;
grant execute on function public.my_view_pages() to authenticated;

-- On the page itself: am I a view-only viewer? Returns the owner's first name, or null.
create or replace function public.view_only_owner(p_birthday_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select public.first_name_of(b.owner_id) from public.page_viewers v join public.birthdays b on b.id = v.birthday_id
  where v.birthday_id = p_birthday_id and v.user_id = auth.uid() and b.owner_id is distinct from auth.uid();
$$;
revoke execute on function public.view_only_owner(uuid) from public, anon;
grant execute on function public.view_only_owner(uuid) to authenticated;

-- Remove a view-only page from your account.
create or replace function public.leave_view_only(p_birthday_id uuid)
returns void language sql volatile security definer set search_path = public as $$
  delete from public.page_viewers where birthday_id = p_birthday_id and user_id = auth.uid();
$$;
revoke execute on function public.leave_view_only(uuid) from public, anon;
grant execute on function public.leave_view_only(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- v0.19.0-dev.5 · Transfer notices live in Alerts with OK and Undo
--   The old owner's "page was transferred" notice carries its transfer, so Alerts
--   can offer Undo while the 24 hours last. Undoing clears that notice.
-- ---------------------------------------------------------------------------
alter table public.owner_notices add column if not exists transfer_id uuid references public.page_transfers(id) on delete set null;

-- New owner: accept. Moves the page and everything on it. Returns { slug }.
create or replace function public.accept_page_transfer(p_token text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  t public.page_transfers;
  b public.birthdays;
  v_me text := public.my_verified_email();
  v_from text;
  v_to text;
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = 'P0001'; end if;
  if coalesce(p_token, '') !~ '^[0-9a-f]{64}$' then raise exception 'This link isn''t valid.' using errcode = 'P0001'; end if;
  select * into t from public.page_transfers
   where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') for update;
  if not found then raise exception 'This link isn''t valid.' using errcode = 'P0001'; end if;
  if t.status <> 'pending' then raise exception 'This link has already been used or cancelled.' using errcode = 'P0001'; end if;
  if t.expires_at <= now() then raise exception 'This link has expired. Ask for a new one.' using errcode = 'P0001'; end if;
  if v_me is null or v_me <> t.to_email then raise exception 'This link isn''t for this account.' using errcode = 'P0001'; end if;
  if public.transfer_blocked(t.birthday_id) is not null then raise exception 'This page can''t be transferred right now.' using errcode = 'P0001'; end if;
  select * into b from public.birthdays where id = t.birthday_id for update;
  if b.owner_id is distinct from t.from_owner then raise exception 'This page has changed hands. Ask for a new link.' using errcode = 'P0001'; end if;
  if (select count(*) from public.birthdays where owner_id = auth.uid()) >= 25 and not public.is_admin() then
    raise exception 'You can have up to 25 birthday pages.' using errcode = 'P0001';
  end if;

  perform set_config('wishwell.transferring', 'on', true);
  update public.birthdays set owner_id = auth.uid(), updated_at = now() where id = b.id;
  perform set_config('wishwell.transferring', 'off', true);

  delete from public.page_viewers where birthday_id = b.id and user_id = auth.uid();
  if t.keep_copy and t.from_owner is not null then
    insert into public.page_viewers (birthday_id, user_id) values (b.id, t.from_owner) on conflict do nothing;
  end if;
  update public.page_transfers set status = 'accepted', to_owner = auth.uid(), accepted_at = now(),
    undo_until = now() + interval '24 hours' where id = t.id;

  v_from := public.first_name_of(t.from_owner);
  v_to := public.first_name_of(auth.uid());
  insert into public.owner_notices (owner_id, title, body, tone, transfer_id) values
    (auth.uid(), b.first_name || '’s page is yours now', v_from || ' transferred it to you with every photo, video and wish. The guest link stays the same.', 'good', null);
  if t.from_owner is not null then
    insert into public.owner_notices (owner_id, title, body, tone, transfer_id) values
      (t.from_owner, b.first_name || '’s page was transferred', v_to || ' accepted it. ' ||
        case when t.keep_copy then 'You keep it view only. ' else '' end || 'You can undo this from Alerts for 24 hours.', 'info', t.id);
  end if;
  return jsonb_build_object('slug', b.slug, 'first_name', b.first_name);
end $$;
revoke execute on function public.accept_page_transfer(text) from public, anon;
grant execute on function public.accept_page_transfer(text) to authenticated;

-- Old owner: undo within 24 hours. Full ownership comes back; the new owner keeps it view only.
create or replace function public.undo_page_transfer(p_transfer_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  t public.page_transfers;
  b public.birthdays;
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = 'P0001'; end if;
  select * into t from public.page_transfers where id = p_transfer_id and from_owner = auth.uid() for update;
  if not found or t.status <> 'accepted' then raise exception 'There''s nothing to undo.' using errcode = 'P0001'; end if;
  if t.undo_until <= now() then raise exception 'The 24 hours to undo have passed.' using errcode = 'P0001'; end if;
  select * into b from public.birthdays where id = t.birthday_id for update;
  if b.owner_id is distinct from t.to_owner then raise exception 'This page has changed hands since.' using errcode = 'P0001'; end if;

  perform set_config('wishwell.transferring', 'on', true);
  update public.birthdays set owner_id = auth.uid(), updated_at = now() where id = b.id;
  perform set_config('wishwell.transferring', 'off', true);

  delete from public.page_viewers where birthday_id = b.id and user_id = auth.uid();
  if t.to_owner is not null then
    insert into public.page_viewers (birthday_id, user_id) values (b.id, t.to_owner) on conflict do nothing;
    insert into public.owner_notices (owner_id, title, body, tone) values
      (t.to_owner, b.first_name || '’s page went back', public.first_name_of(auth.uid()) || ' undid the transfer. You can still view the page.', 'info');
  end if;
  update public.page_transfers set status = 'undone', undone_at = now() where id = t.id;
  update public.owner_notices set read_at = now() where transfer_id = t.id and owner_id = auth.uid() and read_at is null;
  return jsonb_build_object('slug', b.slug);
end $$;
revoke execute on function public.undo_page_transfer(uuid) from public, anon;
grant execute on function public.undo_page_transfer(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- v0.20.0-dev.5 · Daily active users for the admin Accounts tab (#86)
--   One row per person per day (Africa/Johannesburg days), kind 'account' or 'guest'.
--   who is a one-way SHA-256 code: never a user id, email, name or IP.
--   Account users are counted when they open the app or a page signed in;
--   guests when they open a birthday page (record_view). Rows older than 400 days are dropped.
--   Nobody reads the table directly; admins get daily counts only from admin_daily_active.
-- ---------------------------------------------------------------------------
create table if not exists public.daily_activity (
  day date not null,
  kind text not null check (kind in ('account', 'guest')),
  who text not null check (who ~ '^[0-9a-f]{64}$'),
  primary key (day, kind, who)
);
alter table public.daily_activity enable row level security;
revoke all on public.daily_activity from public, anon, authenticated;

-- Internal: count one person for today. Not callable from the browser.
create or replace function public.note_activity(p_kind text, p_key text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare d date := (now() at time zone 'Africa/Johannesburg')::date;
begin
  if p_key is null or p_key = '' then return; end if;
  -- A cap on guests a day, so a script can't flood the table.
  if p_kind = 'guest' and (select count(*) from public.daily_activity where day = d and kind = 'guest') >= 50000 then return; end if;
  insert into public.daily_activity (day, kind, who)
    values (d, p_kind, encode(digest(p_kind || '|' || p_key, 'sha256'), 'hex'))
    on conflict do nothing;
  if random() < 0.01 then delete from public.daily_activity where day < d - 400; end if;
end $$;
revoke execute on function public.note_activity(text, text) from public, anon, authenticated;

-- The signed-in user opened the app today. Called once a day per browser.
create or replace function public.touch_activity()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  perform public.note_activity('account', auth.uid()::text);
end $$;
revoke execute on function public.touch_activity() from public, anon;
grant execute on function public.touch_activity() to authenticated;

-- Admins only: active people per day, oldest first, every day present (zeros included).
create or replace function public.admin_daily_active(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare n int := least(greatest(coalesce(p_days, 30), 1), 365);
        today date := (now() at time zone 'Africa/Johannesburg')::date;
        res jsonb;
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('t', g.day, 'accounts', coalesce(a.accounts, 0), 'guests', coalesce(a.guests, 0)) order by g.day), '[]'::jsonb)
    into res
  from (select (today - i) as day from generate_series(n - 1, 0, -1) i) g
  left join (
    select day, count(*) filter (where kind = 'account')::int as accounts, count(*) filter (where kind = 'guest')::int as guests
    from public.daily_activity where day > today - n group by day
  ) a on a.day = g.day;
  return res;
end $$;
revoke execute on function public.admin_daily_active(int) from public, anon;
grant execute on function public.admin_daily_active(int) to authenticated;
-- ---------------------------------------------------------------------------
-- v0.20.4-dev.3 · Input hardening (#122)
--   Uploads: only real photo and video formats (no SVG, which can carry script).
--   media.path: must be "<its page id>/(images|videos)/<uuid>.<ext>".
--   notification_prefs.timezone: a real time zone, at most 64 characters.
-- ---------------------------------------------------------------------------
update storage.buckets
   set allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif','image/avif',
                                  'video/mp4','video/quicktime','video/webm']
 where id = 'birthday-media';

alter table public.media drop constraint if exists media_path_shape;
alter table public.media add constraint media_path_shape
  check (length(path) <= 200 and path ~ ('^' || birthday_id::text || '/(images|videos)/[0-9a-f-]{36}\.[A-Za-z0-9]{1,8}$'));

alter table public.notification_prefs drop constraint if exists notification_prefs_timezone_len;
alter table public.notification_prefs add constraint notification_prefs_timezone_len check (length(timezone) <= 64);

create or replace function public.notification_prefs_check_tz()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.timezone is not null and not exists (select 1 from pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown time zone: %', left(new.timezone, 64) using errcode = '22023';
  end if;
  return new;
end $$;
revoke execute on function public.notification_prefs_check_tz() from public, anon, authenticated;
drop trigger if exists notification_prefs_check_tz on public.notification_prefs;
create trigger notification_prefs_check_tz before insert or update of timezone on public.notification_prefs
  for each row execute function public.notification_prefs_check_tz();

-- ---------------------------------------------------------------------------
-- v0.20.5-dev.2 · Payments phase 1: Paystack, plans, prices, subscriptions (#130, decisions in #124)
--   Plans: Free (3 new pages, 60 s videos) · Pro (10 pages, memories forever, premium themes)
--          · Pro Plus (unlimited pages, 2-minute videos). Billed yearly.
--   Prices: one row per region and plan, set by admins (local = South Africa in ZAR; global = US, UK,
--   Europe, rest of world). Paystack (South Africa) charges in rand, so global prices are charged at the
--   rand amount worked out from the admin's exchange rates.
--   Only the server (service role) writes checkouts, subscriptions and events: the webhook decides.
-- ---------------------------------------------------------------------------

-- Pages made before payments launched stay free forever and don't count towards the limits.
alter table public.birthdays add column if not exists legacy boolean not null default false;
update public.birthdays set legacy = true where not legacy;

-- account_plans keeps plan = 'free' | 'paid' (reports use it) and gains the tier.
alter table public.account_plans add column if not exists tier text not null default 'free';
alter table public.account_plans drop constraint if exists account_plans_tier_check;
alter table public.account_plans add constraint account_plans_tier_check check (tier in ('free', 'pro', 'pro_plus'));
update public.account_plans set tier = 'pro_plus' where plan = 'paid' and tier = 'free';

-- Prices per region and plan (admins edit; everyone may read, to show them).
create table if not exists public.billing_prices (
  region text not null check (region in ('za', 'us', 'uk', 'eu', 'row')),
  tier text not null check (tier in ('pro', 'pro_plus')),
  currency text not null check (currency in ('ZAR', 'USD', 'GBP', 'EUR')),
  amount numeric(10,2) not null check (amount > 0 and amount <= 100000),
  updated_at timestamptz not null default now(),
  primary key (region, tier)
);
alter table public.billing_prices enable row level security;
revoke insert, update, delete on table public.billing_prices from anon, authenticated;
drop policy if exists "prices read" on public.billing_prices;
create policy "prices read" on public.billing_prices for select to anon, authenticated using (true);
insert into public.billing_prices (region, tier, currency, amount) values
  ('za','pro','ZAR',47), ('za','pro_plus','ZAR',97),
  ('us','pro','USD',4.99), ('us','pro_plus','USD',9.99),
  ('uk','pro','GBP',3.99), ('uk','pro_plus','GBP',7.99),
  ('eu','pro','EUR',4.49), ('eu','pro_plus','EUR',8.99),
  ('row','pro','USD',3.99), ('row','pro_plus','USD',7.99)
on conflict do nothing;

-- One settings row: upgrade discount (% off the price gap) and rand exchange rates.
create table if not exists public.billing_settings (
  id boolean primary key default true check (id),
  upgrade_discount_pct int not null default 50 check (upgrade_discount_pct between 0 and 100),
  zar_per_usd numeric(8,4) not null default 18.40 check (zar_per_usd > 0 and zar_per_usd < 1000),
  zar_per_gbp numeric(8,4) not null default 23.50 check (zar_per_gbp > 0 and zar_per_gbp < 1000),
  zar_per_eur numeric(8,4) not null default 19.60 check (zar_per_eur > 0 and zar_per_eur < 1000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
alter table public.billing_settings enable row level security;
revoke insert, update, delete on table public.billing_settings from anon, authenticated;
drop policy if exists "billing settings read" on public.billing_settings;
create policy "billing settings read" on public.billing_settings for select to anon, authenticated using (true);
insert into public.billing_settings (id) values (true) on conflict do nothing;

-- Every price or setting change: who, when, before and after (admins read).
create table if not exists public.billing_price_changes (
  id bigint generated always as identity primary key,
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now(),
  before jsonb not null,
  after jsonb not null,
  apply_to_renewals boolean not null default false
);
alter table public.billing_price_changes enable row level security;
revoke all on table public.billing_price_changes from anon, authenticated;
grant select on table public.billing_price_changes to authenticated;
drop policy if exists "price changes admin read" on public.billing_price_changes;
create policy "price changes admin read" on public.billing_price_changes for select to authenticated using ((select public.is_admin()));

-- Paystack plan codes, one per plan and rand amount (made by the server the first time it's needed).
create table if not exists public.billing_provider_plans (
  provider text not null default 'paystack',
  tier text not null check (tier in ('pro', 'pro_plus')),
  amount_cents int not null check (amount_cents > 0),
  plan_code text not null,
  created_at timestamptz not null default now(),
  primary key (provider, tier, amount_cents)
);
alter table public.billing_provider_plans enable row level security;
revoke all on table public.billing_provider_plans from anon, authenticated;

-- Each checkout started (the server sets the amount; the webhook checks the payment matches it).
create table if not exists public.billing_checkouts (
  reference text primary key check (reference ~ '^ww_[a-z0-9_]{8,60}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'paystack',
  kind text not null check (kind in ('new', 'upgrade')),
  tier text not null check (tier in ('pro', 'pro_plus')),
  mode text not null check (mode in ('renew', 'once')),
  region text not null check (region in ('za', 'us', 'uk', 'eu', 'row')),
  shown_currency text not null,
  shown_amount numeric(10,2) not null,
  amount_cents int not null check (amount_cents > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  card_country text,
  card_last4 text,
  channel text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  refunded_at timestamptz
);
create index if not exists billing_checkouts_user_idx on public.billing_checkouts (user_id, created_at desc);
alter table public.billing_checkouts enable row level security;
revoke insert, update, delete on table public.billing_checkouts from anon, authenticated;
drop policy if exists "checkouts own read" on public.billing_checkouts;
create policy "checkouts own read" on public.billing_checkouts for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- The account's current paid plan (one per account).
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  provider text not null default 'paystack',
  tier text not null check (tier in ('pro', 'pro_plus')),
  mode text not null check (mode in ('renew', 'once')),
  status text not null check (status in ('active', 'non_renewing', 'past_due', 'cancelled', 'expired', 'refunded')),
  period_start timestamptz not null,
  period_end timestamptz not null,
  customer_code text,
  subscription_code text,
  email_token text,
  card_last4 text,
  last_reference text,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
revoke all on table public.subscriptions from anon, authenticated;
grant select (user_id, provider, tier, mode, status, period_start, period_end, card_last4, updated_at) on table public.subscriptions to authenticated;
drop policy if exists "subscriptions own read" on public.subscriptions;
create policy "subscriptions own read" on public.subscriptions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Every provider event, stored once (a repeated delivery is ignored).
create table if not exists public.billing_events (
  id bigint generated always as identity primary key,
  provider text not null,
  event_key text not null,
  type text not null,
  reference text,
  received_at timestamptz not null default now(),
  payload jsonb not null,
  unique (provider, event_key)
);
alter table public.billing_events enable row level security;
revoke all on table public.billing_events from anon, authenticated;

-- Which region's prices a visitor sees, from their device's time zone.
create or replace function public.billing_region(p_tz text)
returns text language sql immutable set search_path = public as $$
  select case
    when p_tz is null or length(p_tz) > 64 then 'za'
    when p_tz in ('Africa/Johannesburg', 'Africa/Maseru', 'Africa/Mbabane') then 'za'
    when p_tz like 'America/%' or p_tz like 'US/%' or p_tz in ('Pacific/Honolulu') then 'us'
    when p_tz in ('Europe/London', 'Europe/Belfast', 'Europe/Guernsey', 'Europe/Isle_of_Man', 'Europe/Jersey', 'GB', 'GB-Eire') then 'uk'
    when p_tz like 'Europe/%' or p_tz like 'Atlantic/Canary' or p_tz like 'Atlantic/Madeira' or p_tz like 'Atlantic/Azores' then 'eu'
    else 'row' end;
$$;
grant execute on function public.billing_region(text) to anon, authenticated;

-- Plan limits in one place.
create or replace function public.tier_of(p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select tier from public.account_plans where user_id = p_user and plan = 'paid'), 'free');
$$;
revoke execute on function public.tier_of(uuid) from public, anon, authenticated;

create or replace function public.my_plan()
returns jsonb language sql stable security definer set search_path = public as $$
  with t as (select public.tier_of(auth.uid()) as tier)
  select jsonb_build_object(
    'tier', t.tier,
    'page_limit', case t.tier when 'free' then 3 when 'pro' then 10 else null end,
    'pages_used', (select count(*) from public.birthdays where owner_id = auth.uid() and not legacy),
    'legacy_pages', (select count(*) from public.birthdays where owner_id = auth.uid() and legacy),
    'video_seconds', case t.tier when 'pro_plus' then 120 else 60 end,
    'memories_forever', t.tier <> 'free')
  from t where auth.uid() is not null;
$$;
revoke execute on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated;

-- Page limit: Free 3, Pro 10, Pro Plus unlimited (pages from before launch don't count).
create or replace function public.birthdays_owner_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare lim int;
begin
  if auth.uid() is null then return new; end if;   -- SQL editor or migration
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid();
    new.legacy := false;
    new.moderation := 'ok'; new.moderation_reason := null; new.moderation_note := null; new.review_requested_at := null;
    lim := case public.tier_of(new.owner_id) when 'free' then 3 when 'pro' then 10 else null end;
    if not public.is_admin() and lim is not null
       and (select count(*) from public.birthdays where owner_id = new.owner_id and not legacy) >= lim then
      raise exception 'PLAN_LIMIT: your plan allows % new pages.', lim using errcode = 'P0001';
    end if;
  else
    new.legacy := old.legacy;
    if coalesce(current_setting('wishwell.transferring', true), '') <> 'on' then
      new.owner_id := old.owner_id;
    end if;
    if coalesce(current_setting('wishwell.moderating', true), '') <> 'on' then
      new.moderation := old.moderation; new.moderation_reason := old.moderation_reason;
      new.moderation_note := old.moderation_note; new.review_requested_at := old.review_requested_at;
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.birthdays_owner_guard() from public, anon, authenticated;

-- Admin: change prices, upgrade % and rates in one go, checked and logged.
create or replace function public.admin_set_pricing(p jsonb, p_apply_to_renewals boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare before_ jsonb; after_ jsonb; r record; cur text; amt numeric;
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  if jsonb_typeof(p) <> 'object' or jsonb_typeof(coalesce(p->'prices', '[]'::jsonb)) <> 'array'
     or jsonb_array_length(coalesce(p->'prices', '[]'::jsonb)) > 20 then
    raise exception 'Bad pricing' using errcode = '22023';
  end if;
  select jsonb_build_object('prices', (select jsonb_agg(to_jsonb(b) - 'updated_at' order by region, tier) from public.billing_prices b),
                            'settings', (select to_jsonb(s) - 'updated_at' - 'updated_by' - 'id' from public.billing_settings s)) into before_;
  for r in select * from jsonb_to_recordset(coalesce(p->'prices', '[]'::jsonb)) as x(region text, tier text, amount numeric) loop
    if r.region not in ('za','us','uk','eu','row') or r.tier not in ('pro','pro_plus') then raise exception 'Bad region or plan' using errcode = '22023'; end if;
    amt := round(r.amount, 2);
    if amt is null or amt <= 0 or amt > 100000 or amt <> r.amount then raise exception 'Prices must be above 0 with at most 2 decimals' using errcode = '22023'; end if;
    cur := case r.region when 'za' then 'ZAR' when 'uk' then 'GBP' when 'eu' then 'EUR' else 'USD' end;
    update public.billing_prices set amount = amt, currency = cur, updated_at = now() where region = r.region and tier = r.tier;
  end loop;
  if p ? 'settings' then
    update public.billing_settings set
      upgrade_discount_pct = coalesce((p->'settings'->>'upgrade_discount_pct')::int, upgrade_discount_pct),
      zar_per_usd = coalesce((p->'settings'->>'zar_per_usd')::numeric, zar_per_usd),
      zar_per_gbp = coalesce((p->'settings'->>'zar_per_gbp')::numeric, zar_per_gbp),
      zar_per_eur = coalesce((p->'settings'->>'zar_per_eur')::numeric, zar_per_eur),
      updated_at = now(), updated_by = auth.uid()
    where id;
  end if;
  if exists (select 1 from public.billing_prices b1 where b1.tier = 'pro_plus' and b1.amount <= (select b2.amount from public.billing_prices b2 where b2.region = b1.region and b2.tier = 'pro')) then
    raise exception 'Pro Plus must cost more than Pro in every region' using errcode = '22023';
  end if;
  select jsonb_build_object('prices', (select jsonb_agg(to_jsonb(b) - 'updated_at' order by region, tier) from public.billing_prices b),
                            'settings', (select to_jsonb(s) - 'updated_at' - 'updated_by' - 'id' from public.billing_settings s)) into after_;
  if after_ is distinct from before_ then
    insert into public.billing_price_changes (changed_by, before, after, apply_to_renewals) values (auth.uid(), before_, after_, coalesce(p_apply_to_renewals, false));
  end if;
  return after_;
end $$;
revoke execute on function public.admin_set_pricing(jsonb, boolean) from public, anon;
grant execute on function public.admin_set_pricing(jsonb, boolean) to authenticated;
