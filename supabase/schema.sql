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
