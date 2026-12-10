-- Share a single organizer workspace across devices authenticated with the
-- server-side PIN gate. Direct browser access remains denied by RLS.
create table public.fmc_workspaces (
  id uuid primary key default gen_random_uuid(),
  workspace_key text not null unique check (workspace_key = 'primary'),
  name text not null default 'Football Manager Cup',
  created_at timestamptz not null default now()
);

insert into public.fmc_workspaces (workspace_key)
values ('primary')
on conflict (workspace_key) do nothing;

do $$
declare
  table_name text;
begin
  foreach table_name in array array['tournaments', 'teams', 'players', 'participants', 'tournament_entries']
  loop
    execute format('alter table public.%I drop constraint if exists %I', table_name, table_name || '_owner_id_fkey');
    execute format('alter table public.%I alter column owner_id drop default', table_name);
  end loop;

  alter table public.tournaments add constraint tournaments_owner_workspace_fkey foreign key (owner_id) references public.fmc_workspaces (id) on delete cascade;
  alter table public.teams add constraint teams_owner_workspace_fkey foreign key (owner_id) references public.fmc_workspaces (id) on delete cascade;
  alter table public.players add constraint players_owner_workspace_fkey foreign key (owner_id) references public.fmc_workspaces (id) on delete cascade;
  alter table public.participants add constraint participants_owner_workspace_fkey foreign key (owner_id) references public.fmc_workspaces (id) on delete cascade;
  alter table public.tournament_entries add constraint tournament_entries_owner_workspace_fkey foreign key (owner_id) references public.fmc_workspaces (id) on delete cascade;
end;
$$;

alter table public.tournaments add constraint tournaments_owner_name_unique unique (owner_id, name);

create table public.tournament_matches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.fmc_workspaces (id) on delete cascade,
  tournament_id uuid not null,
  round_number integer not null check (round_number > 0),
  date_label text not null,
  home_team_name text not null check (char_length(btrim(home_team_name)) between 1 and 80),
  away_team_name text not null check (char_length(btrim(away_team_name)) between 1 and 80),
  home_score smallint check (home_score between 0 and 99),
  away_score smallint check (away_score between 0 and 99),
  created_at timestamptz not null default now(),
  constraint tournament_matches_tournament_owner_fkey foreign key (tournament_id, owner_id) references public.tournaments (id, owner_id) on delete cascade,
  constraint tournament_matches_distinct_teams check (home_team_name <> away_team_name),
  constraint tournament_matches_both_scores check ((home_score is null) = (away_score is null)),
  constraint tournament_matches_unique_fixture unique (owner_id, tournament_id, round_number, home_team_name, away_team_name)
);

create index tournament_matches_tournament_owner_idx on public.tournament_matches (tournament_id, owner_id, round_number);

create table public.fmc_login_rate_limits (
  ip_hash text primary key check (ip_hash ~ '^[0-9a-f]{64}$'),
  attempts integer not null default 0 check (attempts >= 0),
  window_started_at timestamptz not null default now()
);

create function public.fmc_take_pin_attempt(p_ip_hash text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_attempts integer;
begin
  insert into public.fmc_login_rate_limits (ip_hash, attempts, window_started_at)
  values (p_ip_hash, 1, pg_catalog.now())
  on conflict (ip_hash) do update
  set
    attempts = case
      when public.fmc_login_rate_limits.window_started_at < pg_catalog.now() - interval '15 minutes' then 1
      else public.fmc_login_rate_limits.attempts + 1
    end,
    window_started_at = case
      when public.fmc_login_rate_limits.window_started_at < pg_catalog.now() - interval '15 minutes' then pg_catalog.now()
      else public.fmc_login_rate_limits.window_started_at
    end
  returning attempts into current_attempts;

  return current_attempts <= 5;
end;
$$;

revoke all on function public.fmc_take_pin_attempt(text) from public, anon, authenticated;
grant execute on function public.fmc_take_pin_attempt(text) to service_role;

alter table public.fmc_workspaces enable row level security;
alter table public.tournament_matches enable row level security;
alter table public.fmc_login_rate_limits enable row level security;

drop policy if exists "owners manage tournaments" on public.tournaments;
drop policy if exists "owners manage teams" on public.teams;
drop policy if exists "owners manage players" on public.players;
drop policy if exists "owners manage participants" on public.participants;
drop policy if exists "owners manage tournament entries" on public.tournament_entries;

revoke all on public.fmc_workspaces from anon, authenticated;
revoke all on public.tournaments from anon, authenticated;
revoke all on public.teams from anon, authenticated;
revoke all on public.players from anon, authenticated;
revoke all on public.participants from anon, authenticated;
revoke all on public.tournament_entries from anon, authenticated;
revoke all on public.tournament_matches from anon, authenticated;
revoke all on public.fmc_login_rate_limits from anon, authenticated;

grant all on public.fmc_workspaces to service_role;
grant all on public.tournaments to service_role;
grant all on public.teams to service_role;
grant all on public.players to service_role;
grant all on public.participants to service_role;
grant all on public.tournament_entries to service_role;
grant all on public.tournament_matches to service_role;
grant all on public.fmc_login_rate_limits to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fmc-assets', 'fmc-assets', false, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
