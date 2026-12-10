-- Football Manager Cup: foundational tournament data model.
-- Authentication is future work; every record is scoped to auth.users now.

create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  sport text not null check (char_length(btrim(sport)) between 1 and 60),
  participant_mode text not null check (participant_mode in ('teams', 'individuals')),
  format_key text not null default 'league' check (char_length(btrim(format_key)) between 1 and 60),
  format_config jsonb not null default '{}'::jsonb check (jsonb_typeof(format_config) = 'object'),
  status text not null default 'draft' check (status in ('draft', 'active', 'completed', 'archived')),
  starts_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  short_name text check (short_name is null or char_length(btrim(short_name)) between 1 and 8),
  primary_color text not null default '#102B50' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  secondary_color text not null default '#C6A15B' check (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  unique (owner_id, name),
  unique (id, owner_id)
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  team_id uuid not null,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 100),
  jersey_number smallint check (jersey_number between 0 and 99),
  position text check (position is null or char_length(btrim(position)) <= 40),
  created_at timestamptz not null default now(),
  foreign key (team_id, owner_id) references public.teams (id, owner_id) on delete cascade,
  unique (team_id, jersey_number)
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  participant_type text not null default 'person'
    check (participant_type in ('person', 'marble', 'car', 'racer', 'custom')),
  attributes jsonb not null default '{}'::jsonb check (jsonb_typeof(attributes) = 'object'),
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.tournament_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tournament_id uuid not null,
  team_id uuid,
  participant_id uuid,
  seed_number integer check (seed_number is null or seed_number > 0),
  group_label text check (group_label is null or char_length(btrim(group_label)) between 1 and 40),
  created_at timestamptz not null default now(),
  foreign key (tournament_id, owner_id) references public.tournaments (id, owner_id) on delete cascade,
  foreign key (team_id, owner_id) references public.teams (id, owner_id) on delete cascade,
  foreign key (participant_id, owner_id) references public.participants (id, owner_id) on delete cascade,
  check ((team_id is not null) <> (participant_id is not null)),
  unique (tournament_id, team_id),
  unique (tournament_id, participant_id)
);

create index players_owner_id_idx on public.players (owner_id);
create index players_team_owner_idx on public.players (team_id, owner_id);
create index tournament_entries_owner_idx on public.tournament_entries (owner_id);
create index tournament_entries_tournament_owner_idx on public.tournament_entries (tournament_id, owner_id);
create index tournament_entries_team_owner_idx on public.tournament_entries (team_id, owner_id) where team_id is not null;
create index tournament_entries_participant_owner_idx on public.tournament_entries (participant_id, owner_id) where participant_id is not null;

-- Keep the documented 25-player team limit safe under concurrent inserts.
create function public.enforce_team_player_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  roster_size integer;
begin
  perform 1
  from public.teams
  where id = new.team_id and owner_id = new.owner_id
  for update;

  if tg_op = 'UPDATE' then
    select count(*) into roster_size
    from public.players
    where team_id = new.team_id and owner_id = new.owner_id and id <> old.id;
  else
    select count(*) into roster_size
    from public.players
    where team_id = new.team_id and owner_id = new.owner_id;
  end if;

  if roster_size >= 25 then
    raise exception 'A team cannot have more than 25 players.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger players_max_25_per_team
before insert or update of team_id, owner_id on public.players
for each row execute function public.enforce_team_player_limit();

revoke execute on function public.enforce_team_player_limit() from public, anon, authenticated;

alter table public.tournaments enable row level security;
alter table public.teams enable row level security;
alter table public.players enable row level security;
alter table public.participants enable row level security;
alter table public.tournament_entries enable row level security;

grant select, insert, update, delete on public.tournaments to authenticated;
grant select, insert, update, delete on public.teams to authenticated;
grant select, insert, update, delete on public.players to authenticated;
grant select, insert, update, delete on public.participants to authenticated;
grant select, insert, update, delete on public.tournament_entries to authenticated;

create policy "owners manage tournaments"
on public.tournaments for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "owners manage teams"
on public.teams for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "owners manage players"
on public.players for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "owners manage participants"
on public.participants for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "owners manage tournament entries"
on public.tournament_entries for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);
