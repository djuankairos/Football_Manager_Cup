-- Goal scorer metadata is supplementary to the manually entered final score.
drop trigger if exists tournament_match_goals_sync_score on public.tournament_match_goals;
drop function if exists public.fmc_sync_match_goal_score();
