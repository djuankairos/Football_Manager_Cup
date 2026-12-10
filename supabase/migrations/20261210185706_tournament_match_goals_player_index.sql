create index tournament_match_goals_player_idx
  on public.tournament_match_goals (player_id)
  where player_id is not null;
