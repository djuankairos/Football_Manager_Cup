alter table public.tournament_matches
  drop constraint tournament_matches_home_team_name_check,
  drop constraint tournament_matches_away_team_name_check,
  add constraint tournament_matches_home_team_name_length
    check (char_length(btrim(home_team_name)) between 1 and 120),
  add constraint tournament_matches_away_team_name_length
    check (char_length(btrim(away_team_name)) between 1 and 120);
