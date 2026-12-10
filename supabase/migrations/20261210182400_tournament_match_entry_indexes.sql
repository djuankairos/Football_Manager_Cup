create index tournament_matches_home_entry_idx
  on public.tournament_matches (home_entry_id, owner_id, tournament_id)
  where home_entry_id is not null;

create index tournament_matches_away_entry_idx
  on public.tournament_matches (away_entry_id, owner_id, tournament_id)
  where away_entry_id is not null;
