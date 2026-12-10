import "server-only";

import { getSupabaseAdmin } from "@/lib/server/supabase-admin";

const tournamentName = "Copa Nocturna";
const demoTeams = ["Atlético Norte", "Real Cantera", "Deportivo Sol", "Unión Central"];

const demoMatches = [
  { round_number: 1, date_label: "JUE 10 DIC · 18:00", home_team_name: "Atlético Norte", away_team_name: "Real Cantera", home_score: 2, away_score: 1 },
  { round_number: 1, date_label: "JUE 10 DIC · 19:00", home_team_name: "Deportivo Sol", away_team_name: "Unión Central", home_score: 0, away_score: 0 },
  { round_number: 2, date_label: "SÁB 12 DIC · 17:00", home_team_name: "Real Cantera", away_team_name: "Deportivo Sol", home_score: 1, away_score: 3 },
  { round_number: 2, date_label: "SÁB 12 DIC · 18:00", home_team_name: "Unión Central", away_team_name: "Atlético Norte", home_score: null, away_score: null },
  { round_number: 3, date_label: "LUN 14 DIC · 19:00", home_team_name: "Atlético Norte", away_team_name: "Deportivo Sol", home_score: null, away_score: null },
  { round_number: 3, date_label: "LUN 14 DIC · 20:00", home_team_name: "Real Cantera", away_team_name: "Unión Central", home_score: null, away_score: null },
];

export type PersistedDemoMatch = {
  id: string;
  round: number;
  date: string;
  home: string;
  away: string;
  homeGoals: number | null;
  awayGoals: number | null;
};

export async function ensureDemoTournament(): Promise<{ ownerId: string; tournamentId: string }> {
  const supabase = getSupabaseAdmin();
  const { data: workspace, error: workspaceError } = await supabase
    .from("fmc_workspaces")
    .select("id")
    .eq("workspace_key", "primary")
    .single();
  if (workspaceError || !workspace) throw new Error("Could not load the shared workspace.");
  const ownerId = workspace.id as string;

  const { error: tournamentUpsertError } = await supabase.from("tournaments").upsert({
    owner_id: ownerId,
    name: tournamentName,
    sport: "Fútbol 5",
    participant_mode: "teams",
    format_key: "league",
    format_config: { demo: true, rounds: 3 },
    status: "active",
  }, { onConflict: "owner_id,name", ignoreDuplicates: true });
  if (tournamentUpsertError) throw new Error("Could not prepare the sample tournament.");

  const { data: tournament, error: tournamentError } = await supabase
    .from("tournaments")
    .select("id")
    .eq("owner_id", ownerId)
    .eq("name", tournamentName)
    .single();
  if (tournamentError || !tournament) throw new Error("Could not load the sample tournament.");
  const tournamentId = tournament.id as string;

  const teamRows = demoTeams.map((name) => ({ owner_id: ownerId, name }));
  const { error: teamError } = await supabase.from("teams").upsert(teamRows, {
    onConflict: "owner_id,name",
    ignoreDuplicates: true,
  });
  if (teamError) throw new Error("Could not prepare sample teams.");

  const { data: savedTeams, error: savedTeamsError } = await supabase
    .from("teams")
    .select("id,name")
    .eq("owner_id", ownerId)
    .in("name", demoTeams);
  if (savedTeamsError || !savedTeams) throw new Error("Could not load sample teams.");
  const entries = savedTeams.map((team) => ({
    owner_id: ownerId,
    tournament_id: tournamentId,
    team_id: team.id,
  }));
  const { error: entriesError } = await supabase.from("tournament_entries").upsert(entries, {
    onConflict: "tournament_id,team_id",
    ignoreDuplicates: true,
  });
  if (entriesError) throw new Error("Could not prepare tournament entries.");

  const matchRows = demoMatches.map((match) => ({
    owner_id: ownerId,
    tournament_id: tournamentId,
    ...match,
  }));
  const { error: matchError } = await supabase.from("tournament_matches").upsert(matchRows, {
    onConflict: "owner_id,tournament_id,round_number,home_team_name,away_team_name",
    ignoreDuplicates: true,
  });
  if (matchError) throw new Error("Could not prepare sample fixtures.");

  return { ownerId, tournamentId };
}

export async function getDemoMatches(): Promise<PersistedDemoMatch[]> {
  const supabase = getSupabaseAdmin();
  const { ownerId, tournamentId } = await ensureDemoTournament();
  const { data, error } = await supabase
    .from("tournament_matches")
    .select("id,round_number,date_label,home_team_name,away_team_name,home_score,away_score")
    .eq("owner_id", ownerId)
    .eq("tournament_id", tournamentId)
    .order("round_number")
    .order("date_label");
  if (error || !data) throw new Error("Could not load tournament matches.");
  return data.map((match) => ({
    id: match.id as string,
    round: match.round_number as number,
    date: match.date_label as string,
    home: match.home_team_name as string,
    away: match.away_team_name as string,
    homeGoals: match.home_score as number | null,
    awayGoals: match.away_score as number | null,
  }));
}
