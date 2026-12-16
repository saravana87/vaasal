-- create kolams gallery
--
-- One row for each kolam somebody chose to put on the public wall.
-- The drawing itself is the short code the app already puts in links
-- (src/kolam/codec.ts), so a row is a few dozen bytes.
--
-- Who can do what through the Data API:
--   anyone, signed in or not   read rows that are not hidden
--   a signed-in person         add rows as themself, read and delete their own
--   nobody                     edit a row, or set owner_id, hidden or created_at

create table public.kolams (
  id            bigint generated always as identity primary key,
  owner_id      text not null default auth.uid() references auth."user"(id) on delete cascade,
  code          text not null,
  artist        text not null,
  title         text not null default '',
  place         text not null default '',
  from_doorstep boolean not null default false,
  hidden        boolean not null default false,
  created_at    timestamptz not null default now(),

  constraint kolams_code_shape check (
    code ~ '^(s[0-9]{1,2}|d[0-9]{1,2}|r[0-9]{1,2}x[0-9]{1,2})-[A-Za-z0-9_-]{1,80}$'
  ),
  constraint kolams_artist_len check (char_length(artist) between 1 and 40 and artist = btrim(artist)),
  constraint kolams_title_len check (char_length(title) <= 60),
  constraint kolams_place_len check (char_length(place) <= 60),
  -- The same person cannot put the same kolam up twice. This index also serves
  -- "my kolams" lookups by owner_id.
  constraint kolams_once_per_person unique (owner_id, code)
);

-- The wall reads newest first and never shows hidden rows.
create index kolams_wall_idx on public.kolams (created_at desc) where not hidden;

-- One account cannot fill the wall. It runs as the person inserting, so the
-- count goes through the same row level security as any other read of theirs.
create function public.kolams_limit_per_person() returns trigger
  language plpgsql
  set search_path = ''
as $$
begin
  if (select count(*) from public.kolams k where k.owner_id = new.owner_id) >= 60 then
    raise exception 'This account already has 60 kolams on the wall'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger kolams_limit_per_person
  before insert on public.kolams
  for each row execute function public.kolams_limit_per_person();

-- New tables get row level security automatically; state it anyway.
alter table public.kolams enable row level security;

create policy "kolams_read_wall_or_own" on public.kolams for select
  to anon, authenticated
  using (not hidden or owner_id = (select auth.uid()));

create policy "kolams_insert_own" on public.kolams for insert
  to authenticated
  with check (owner_id = (select auth.uid()) and not hidden);

create policy "kolams_delete_own" on public.kolams for delete
  to authenticated
  using (owner_id = (select auth.uid()));

-- The Data API reaches a table only after a grant. Insert is granted column by
-- column, so a request cannot name owner_id, hidden or created_at at all.
grant select on public.kolams to anon, authenticated;
grant insert (code, artist, title, place, from_doorstep) on public.kolams to authenticated;
grant delete on public.kolams to authenticated;
