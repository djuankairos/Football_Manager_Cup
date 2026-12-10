alter table public.tournament_matches
  add constraint tournament_matches_id_owner_tournament_key
  unique (id, owner_id, tournament_id);

create table public.tournament_match_goals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  tournament_id uuid not null,
  match_id uuid not null,
  entry_id uuid not null,
  player_id uuid references public.players (id) on delete set null,
  player_name text not null check (char_length(btrim(player_name)) between 1 and 100),
  minute smallint check (minute is null or minute between 0 and 150),
  created_at timestamptz not null default now(),
  constraint tournament_match_goals_match_fkey
    foreign key (match_id, owner_id, tournament_id)
    references public.tournament_matches (id, owner_id, tournament_id) on delete cascade,
  constraint tournament_match_goals_entry_fkey
    foreign key (entry_id, owner_id, tournament_id)
    references public.tournament_entries (id, owner_id, tournament_id) on delete cascade
);

create index tournament_match_goals_match_idx
  on public.tournament_match_goals (match_id, owner_id, tournament_id);

create index tournament_match_goals_entry_idx
  on public.tournament_match_goals (entry_id, owner_id, tournament_id);

alter table public.tournament_match_goals enable row level security;
revoke all on public.tournament_match_goals from anon, authenticated;
grant all on public.tournament_match_goals to service_role;

create function public.fmc_sync_match_goal_score()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  entry_team_id uuid;
  remaining_goals integer;
begin
  if tg_op = 'INSERT' then
    if new.player_id is null then
      raise exception 'Choose a player for the goal.' using errcode = '23514';
    end if;

    select e.team_id into entry_team_id
    from public.tournament_entries e
    join public.tournament_matches m
      on m.tournament_id = e.tournament_id and m.owner_id = e.owner_id
    where e.id = new.entry_id
      and e.owner_id = new.owner_id
      and e.tournament_id = new.tournament_id
      and (m.home_entry_id = e.id or m.away_entry_id = e.id)
      and m.id = new.match_id;
    if not found or entry_team_id is null then
      raise exception 'The selected team does not play in this match.' using errcode = '23514';
    end if;

    if not exists (
      select 1 from public.players p
      where p.id = new.player_id and p.owner_id = new.owner_id and p.team_id = entry_team_id
    ) then
      raise exception 'The selected player is not in this team.' using errcode = '23514';
    end if;

    update public.tournament_matches
    set home_score = coalesce(home_score, 0) + 1
    where id = new.match_id and owner_id = new.owner_id and tournament_id = new.tournament_id and home_entry_id = new.entry_id;
    if not found then
      update public.tournament_matches
      set away_score = coalesce(away_score, 0) + 1
      where id = new.match_id and owner_id = new.owner_id and tournament_id = new.tournament_id and away_entry_id = new.entry_id;
    end if;
    if not found then
      raise exception 'Could not update the match score.' using errcode = '23514';
    end if;
    return new;
  end if;

  perform 1 from public.tournament_matches
  where id = old.match_id and owner_id = old.owner_id and tournament_id = old.tournament_id
  for update;
  if not found then
    return old;
  end if;

  select count(*) into remaining_goals
  from public.tournament_match_goals g
  where g.match_id = old.match_id and g.owner_id = old.owner_id and g.tournament_id = old.tournament_id and g.entry_id = old.entry_id;

  update public.tournament_matches
  set home_score = case when coalesce(home_score, 0) - 1 > remaining_goals then coalesce(home_score, 0) - 1 else remaining_goals end
  where id = old.match_id and owner_id = old.owner_id and tournament_id = old.tournament_id and home_entry_id = old.entry_id;
  if not found then
    update public.tournament_matches
    set away_score = case when coalesce(away_score, 0) - 1 > remaining_goals then coalesce(away_score, 0) - 1 else remaining_goals end
    where id = old.match_id and owner_id = old.owner_id and tournament_id = old.tournament_id and away_entry_id = old.entry_id;
  end if;
  return old;
end;
$$;

revoke all on function public.fmc_sync_match_goal_score() from public, anon, authenticated;
grant execute on function public.fmc_sync_match_goal_score() to service_role;

create trigger tournament_match_goals_sync_score
after insert or delete on public.tournament_match_goals
for each row execute function public.fmc_sync_match_goal_score();
