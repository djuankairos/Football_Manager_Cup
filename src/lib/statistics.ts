export type StatisticsTournament = { id: string; status: string };
export type StatisticsEntry = { id: string; tournament_id: string; team_id: string | null; participant_id: string | null };
export type StatisticsMatch = {
  tournament_id: string;
  home_entry_id: string | null;
  away_entry_id: string | null;
  home_team_name: string;
  away_team_name: string;
  home_score: number | null;
  away_score: number | null;
};
export type StatisticsGoal = { entry_id: string; player_id: string | null; player_name: string; tournament_id: string };
export type StatisticsTeam = { id: string; name: string };
export type StatisticsPlayer = { id: string; full_name: string; team_id: string };

export type TeamStanding = {
  key: string;
  name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
};

export type TopScorer = { key: string; name: string; teamName: string; goals: number };

export type GlobalStatistics = {
  totals: {
    teams: number;
    players: number;
    participants: number;
    tournaments: number;
    activeTournaments: number;
    completedTournaments: number;
    matches: number;
    playedMatches: number;
    scheduledMatches: number;
    goals: number;
  };
  teamStandings: TeamStanding[];
  topScorers: TopScorer[];
};

export function buildGlobalStatistics(input: {
  teams: StatisticsTeam[];
  players: StatisticsPlayer[];
  participantsCount: number;
  tournaments: StatisticsTournament[];
  entries: StatisticsEntry[];
  matches: StatisticsMatch[];
  goals: StatisticsGoal[];
}): GlobalStatistics {
  const tournamentIds = new Set(input.tournaments.map(({ id }) => id));
  const tournaments = input.tournaments;
  const matches = input.matches.filter((match) => tournamentIds.has(match.tournament_id));
  const entries = input.entries.filter((entry) => tournamentIds.has(entry.tournament_id));
  const goals = input.goals.filter((goal) => tournamentIds.has(goal.tournament_id));
  const teamById = new Map(input.teams.map((team) => [team.id, team.name]));
  const playerById = new Map(input.players.map((player) => [player.id, player]));
  const entryById = new Map(entries.map((entry) => [entry.id, entry]));
  const table = new Map<string, TeamStanding>();

  const getStanding = (entryId: string | null, displayName: string): TeamStanding => {
    const entry = entryId ? entryById.get(entryId) : undefined;
    const key = entry?.team_id ?? entry?.participant_id ?? entryId ?? `name:${displayName}`;
    const name = (entry?.team_id && teamById.get(entry.team_id)) || displayName;
    const current = table.get(key) ?? { key, name, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 };
    table.set(key, current);
    return current;
  };

  let goalsFromResults = 0;
  let playedMatches = 0;
  for (const match of matches) {
    const home = getStanding(match.home_entry_id, match.home_team_name);
    const away = getStanding(match.away_entry_id, match.away_team_name);
    if (match.home_score === null || match.away_score === null) continue;
    playedMatches += 1;
    goalsFromResults += match.home_score + match.away_score;
    home.played += 1;
    away.played += 1;
    home.goalsFor += match.home_score;
    home.goalsAgainst += match.away_score;
    away.goalsFor += match.away_score;
    away.goalsAgainst += match.home_score;
    if (match.home_score > match.away_score) { home.won += 1; home.points += 3; away.lost += 1; }
    else if (match.home_score < match.away_score) { away.won += 1; away.points += 3; home.lost += 1; }
    else { home.drawn += 1; away.drawn += 1; home.points += 1; away.points += 1; }
  }

  const teamStandings = [...table.values()].sort((a, b) => b.points - a.points || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor || a.name.localeCompare(b.name, "es"));
  const scorers = new Map<string, TopScorer>();
  for (const goal of goals) {
    const key = goal.player_id ?? `${goal.entry_id}:${goal.player_name}`;
    const player = goal.player_id ? playerById.get(goal.player_id) : undefined;
    const entry = entryById.get(goal.entry_id);
    const teamName = (player && teamById.get(player.team_id)) || (entry?.team_id && teamById.get(entry.team_id)) || "";
    const scorer = scorers.get(key) ?? { key, name: player?.full_name ?? goal.player_name, teamName, goals: 0 };
    scorer.goals += 1;
    scorers.set(key, scorer);
  }

  const completedTournaments = tournaments.filter(({ status }) => status === "completed" || status === "finished").length;
  return {
    totals: {
      teams: input.teams.length,
      players: input.players.length,
      participants: input.participantsCount,
      tournaments: tournaments.length,
      activeTournaments: tournaments.filter(({ status }) => status !== "draft" && status !== "completed" && status !== "finished").length,
      completedTournaments,
      matches: matches.length,
      playedMatches,
      scheduledMatches: matches.length - playedMatches,
      goals: goalsFromResults,
    },
    teamStandings,
    topScorers: [...scorers.values()].sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name, "es")),
  };
}
