"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRightIcon, PlusIcon } from "@/components/icons";

type Match = {
  id: string;
  round_number: number;
  date_label: string;
  home_team_name: string;
  away_team_name: string;
  home_score: number | null;
  away_score: number | null;
  scheduled_at: string | null;
  venue: string | null;
  home_entry_id: string | null;
  away_entry_id: string | null;
  goals: Goal[];
};
type PlayerOption = { id: string; full_name: string; jersey_number: number | null; position: string | null };
type Goal = { id: string; entry_id: string; player_id: string | null; player_name: string; minute: number | null };
type Tournament = { id: string; name: string; sport: string; participant_mode: "teams" | "individuals"; format_key: string; format_config: { group_count?: number; qualifiers_per_group?: number }; status: string };
type Props = { tournamentId: string; tournamentName: string; sport: string; formatKey: string; onBack: () => void };
type Standing = { name: string; played: number; won: number; drawn: number; lost: number; goalsFor: number; goalsAgainst: number; points: number };
type ScorerStanding = { key: string; name: string; goals: number };

function calculateStandings(matches: Match[]): Standing[] {
  const table = new Map<string, Standing>();
  for (const match of matches) {
    if (!table.has(match.home_team_name)) table.set(match.home_team_name, { name: match.home_team_name, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 });
    if (!table.has(match.away_team_name)) table.set(match.away_team_name, { name: match.away_team_name, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 });
    if (match.home_score === null || match.away_score === null) continue;
    const home = table.get(match.home_team_name)!;
    const away = table.get(match.away_team_name)!;
    home.played += 1; away.played += 1;
    home.goalsFor += match.home_score; home.goalsAgainst += match.away_score;
    away.goalsFor += match.away_score; away.goalsAgainst += match.home_score;
    if (match.home_score > match.away_score) { home.won += 1; home.points += 3; away.lost += 1; }
    else if (match.home_score < match.away_score) { away.won += 1; away.points += 3; home.lost += 1; }
    else { home.drawn += 1; home.points += 1; away.drawn += 1; away.points += 1; }
  }
  return [...table.values()].sort((a, b) => b.points - a.points || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor || a.name.localeCompare(b.name, "es"));
}

function getMatchGroupLabel(match: Match): string | null {
  return /^(Grupo [A-P]) ·/.exec(match.date_label)?.[1] ?? null;
}

function StandingsTable({ standings, competitorLabel, qualifierCount }: { standings: Standing[]; competitorLabel: string; qualifierCount?: number }) {
  return <>
    <div className="standings-scroll"><table className="standings-table"><thead><tr><th scope="col">POS</th><th scope="col" className="team-col">{competitorLabel}</th><th scope="col">PJ</th><th scope="col">G</th><th scope="col">E</th><th scope="col">P</th><th scope="col">GF</th><th scope="col">GC</th><th scope="col">DG</th><th scope="col">PTS</th>{qualifierCount ? <th scope="col">CLASIFICA</th> : null}</tr></thead><tbody>{standings.map((row, index) => { const difference = row.goalsFor - row.goalsAgainst; return <tr key={row.name}><td><span className="position-number">{String(index + 1).padStart(2, "0")}</span></td><th scope="row" className="team-name-cell"><span className="team-crest">{row.name.split(" ").slice(0,2).map((part) => part[0]).join("")}</span><span>{row.name}</span></th><td>{row.played}</td><td>{row.won}</td><td>{row.drawn}</td><td>{row.lost}</td><td>{row.goalsFor}</td><td>{row.goalsAgainst}</td><td className={difference > 0 ? "positive-difference" : difference < 0 ? "negative-difference" : ""}>{difference > 0 ? `+${difference}` : difference}</td><td className="points-cell">{row.points}</td>{qualifierCount ? <td>{index < qualifierCount ? <span className="qualification-badge">Clasifica</span> : "—"}</td> : null}</tr>; })}</tbody></table></div>
    <div className="standings-legend"><span>PJ partidos · GF a favor · GC en contra · DG diferencia · PTS puntos</span><span>Empates 1 · Victorias 3</span></div>
  </>;
}

function calculateScorers(matches: Match[]): ScorerStanding[] {
  const scorers = new Map<string, ScorerStanding>();
  for (const match of matches) {
    for (const goal of match.goals ?? []) {
      const key = goal.player_id ?? `${goal.entry_id}:${goal.player_name}`;
      const scorer = scorers.get(key) ?? { key, name: goal.player_name, goals: 0 };
      scorer.goals += 1;
      scorers.set(key, scorer);
    }
  }
  return [...scorers.values()].sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name, "es"));
}

export function TournamentCalendar({ tournamentId, tournamentName, sport, formatKey, onBack }: Props) {
  const [matches, setMatches] = useState<Match[]>([]);
  const [scorerPlayers, setScorerPlayers] = useState<Record<string, PlayerOption[]>>({});
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [daysBetweenRounds, setDaysBetweenRounds] = useState("7");
  const [minutesBetweenMatches, setMinutesBetweenMatches] = useState("90");
  const [venue, setVenue] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ scheduledAt: "", venue: "", homeGoals: "", awayGoals: "" });
  const [goalFormMatchId, setGoalFormMatchId] = useState<string | null>(null);
  const [goalEntryId, setGoalEntryId] = useState("");
  const [goalPlayerId, setGoalPlayerId] = useState("");
  const [goalMinute, setGoalMinute] = useState("");
  const [goalSaving, setGoalSaving] = useState(false);
  const [clockMatchId, setClockMatchId] = useState<string | null>(null);
  const [clockOpen, setClockOpen] = useState(false);
  const hasMatches = matches.length > 0;

  const loadMatches = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/tournaments/${tournamentId}/matches`, { cache: "no-store" });
      const result = await response.json() as { matches?: Match[]; tournament?: Tournament; scorerOptions?: { entry_id: string; players: PlayerOption[] }[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudo cargar el calendario.");
      setMatches((result.matches ?? []).map((match) => ({ ...match, goals: match.goals ?? [] }))); setScorerPlayers(Object.fromEntries((result.scorerOptions ?? []).map((option) => [option.entry_id, option.players]))); setTournament(result.tournament ?? null); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo cargar el calendario."); }
    finally { setLoading(false); }
  }, [tournamentId]);

  useEffect(() => { const timer = window.setTimeout(() => { void loadMatches(); }, 0); return () => window.clearTimeout(timer); }, [loadMatches]);

  async function generateCalendar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    const start = new Date(`${startDate}T${startTime}`);
    if (!startDate || Number.isNaN(start.getTime())) { setError("Elige una fecha y hora válidas para el primer partido."); setSaving(false); return; }
    try {
      const response = await fetch(`/api/tournaments/${tournamentId}/matches`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startsAt: start.toISOString(), daysBetweenRounds: Number(daysBetweenRounds), minutesBetweenMatches: Number(minutesBetweenMatches), venue }),
      });
      const result = await response.json() as { created?: number; error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudo generar el calendario.");
      await loadMatches();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo generar el calendario."); }
    finally { setSaving(false); }
  }

  function beginEdit(match: Match) {
    setEditingId(match.id);
    setDraft({ scheduledAt: match.scheduled_at ? toLocalInput(match.scheduled_at) : "", venue: match.venue ?? "", homeGoals: match.home_score?.toString() ?? "", awayGoals: match.away_score?.toString() ?? "" });
    setError("");
  }

  async function saveMatch(event: FormEvent<HTMLFormElement>, match: Match) {
    event.preventDefault(); setSaving(true); setError("");
    const scheduledAt = draft.scheduledAt ? new Date(draft.scheduledAt) : null;
    if (draft.scheduledAt && Number.isNaN(scheduledAt?.getTime())) { setError("Revisa la fecha y hora del partido."); setSaving(false); return; }
    const hasHomeScore = draft.homeGoals.trim() !== "";
    const hasAwayScore = draft.awayGoals.trim() !== "";
    if (hasHomeScore !== hasAwayScore) { setError("Completa los dos marcadores o deja ambos vacíos."); setSaving(false); return; }
    const homeGoals = hasHomeScore ? Number(draft.homeGoals) : null;
    const awayGoals = hasAwayScore ? Number(draft.awayGoals) : null;
    if (hasHomeScore && (!Number.isInteger(homeGoals) || !Number.isInteger(awayGoals) || homeGoals! < 0 || awayGoals! < 0 || homeGoals! > 99 || awayGoals! > 99)) { setError("Los marcadores deben ser números enteros entre 0 y 99."); setSaving(false); return; }
    try {
      const response = await fetch(`/api/tournaments/${tournamentId}/matches/${match.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledAt: scheduledAt?.toISOString() ?? null, venue: draft.venue, homeGoals, awayGoals }),
      });
      const result = await response.json() as { match?: Match; error?: string };
      if (!response.ok || !result.match) throw new Error(result.error ?? "No se pudo guardar el partido.");
      setMatches((current) => current.map((item) => item.id === match.id ? { ...item, ...result.match, goals: item.goals ?? [] } : item)); setEditingId(null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar el partido."); }
    finally { setSaving(false); }
  }

  function openGoalForm(match: Match) {
    const homeEntryId = match.home_entry_id ?? "";
    const awayEntryId = match.away_entry_id ?? "";
    const entryId = scorerPlayers[homeEntryId]?.length ? homeEntryId : awayEntryId;
    const players = scorerPlayers[entryId] ?? [];
    setGoalFormMatchId(match.id); setGoalEntryId(entryId); setGoalPlayerId(players[0]?.id ?? ""); setGoalMinute(""); setError("");
  }

  async function recordGoal(event: FormEvent<HTMLFormElement>, match: Match) {
    event.preventDefault();
    if (!goalEntryId || !goalPlayerId) { setError("Elige el equipo y el jugador que anotó."); return; }
    setGoalSaving(true); setError("");
    try {
      const response = await fetch(`/api/tournaments/${tournamentId}/matches/${match.id}/goals`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ entryId: goalEntryId, playerId: goalPlayerId, minute: goalMinute }) });
      const result = await response.json() as { goal?: Goal; score?: { home: number | null; away: number | null }; error?: string };
      if (!response.ok || !result.goal || !result.score) throw new Error(result.error ?? "No se pudo registrar el goleador.");
      setMatches((current) => current.map((item) => item.id === match.id ? { ...item, home_score: result.score!.home, away_score: result.score!.away, goals: [...item.goals, result.goal!] } : item));
      setGoalMinute(""); setGoalFormMatchId(null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo registrar el goleador."); }
    finally { setGoalSaving(false); }
  }

  async function removeGoal(match: Match, goalId: string) {
    setGoalSaving(true); setError("");
    try {
      const response = await fetch(`/api/tournaments/${tournamentId}/matches/${match.id}/goals/${goalId}`, { method: "DELETE" });
      const result = await response.json() as { score?: { home: number | null; away: number | null }; error?: string };
      if (!response.ok || !result.score) throw new Error(result.error ?? "No se pudo corregir el goleador.");
      setMatches((current) => current.map((item) => item.id === match.id ? { ...item, home_score: result.score!.home, away_score: result.score!.away, goals: item.goals.filter((goal) => goal.id !== goalId) } : item));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo corregir el goleador."); }
    finally { setGoalSaving(false); }
  }

  const title = tournament?.name ?? tournamentName;
  const matchCount = matches.length;
  const playedCount = matches.filter((match) => match.home_score !== null && match.away_score !== null).length;
  const standings = calculateStandings(matches);
  const groupLabels = [...new Set(matches.map(getMatchGroupLabel).filter((label): label is string => label !== null))].sort();
  const standingsByGroup = groupLabels.map((label) => ({
    label,
    standings: calculateStandings(matches.filter((match) => getMatchGroupLabel(match) === label)),
  }));
  const scorers = calculateScorers(matches);
  return <section className="tournament-page" aria-labelledby="calendar-title">
    <button className="demo-back" onClick={onBack}>← <span>Volver al torneo</span></button>
    <div className="tournament-page-heading"><span className="section-kicker">{sport} · PROGRAMACIÓN</span><h1 id="calendar-title">Calendario de <em>{title}</em></h1><p>Programa las jornadas y administra la fecha, hora, cancha y resultado de cada partido.</p></div>
    {error && <p className="tournament-form-error team-error" role="alert">{error}</p>}
    {loading ? <p className="demo-loading" role="status">Cargando calendario…</p> : !hasMatches ? formatKey === "league" || formatKey === "league_home_away" || formatKey === "groups" ? <form className="tournament-form schedule-create-form" onSubmit={generateCalendar}>
      <div className="schedule-form-intro"><span className="section-kicker">GENERACIÓN AUTOMÁTICA</span><h2>{formatKey === "groups" ? "Fase de grupos" : formatKey === "league_home_away" ? "Liga a dos vueltas" : "Liga a una vuelta"}</h2><p>{formatKey === "groups" ? `Se sortearán ${tournament?.format_config.group_count ?? "los"} grupos equilibrados. Cada grupo jugará todos contra todos una vez; los primeros ${tournament?.format_config.qualifiers_per_group ?? "clasificados"} puestos se marcarán en cada tabla.` : formatKey === "league_home_away" ? "Cada pareja juega dos veces, alternando quién hace de local. Si hay un número impar, cada jornada tendrá un equipo libre." : "Todos juegan contra todos una vez. Si hay un número impar, cada jornada tendrá un equipo libre."}</p></div>
      <div className="tournament-form-row"><label className="tournament-field"><span>Fecha del primer partido</span><input aria-label="Fecha del primer partido" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required /></label><label className="tournament-field"><span>Hora del primer partido</span><input aria-label="Hora del primer partido" type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} required /></label></div>
      <div className="tournament-form-row"><label className="tournament-field"><span>Días entre jornadas</span><input type="number" min="0" max="60" value={daysBetweenRounds} onChange={(event) => setDaysBetweenRounds(event.target.value)} required /></label><label className="tournament-field"><span>Minutos entre partidos de la jornada</span><input type="number" min="30" max="360" step="15" value={minutesBetweenMatches} onChange={(event) => setMinutesBetweenMatches(event.target.value)} required /></label></div>
      <label className="tournament-field"><span>Cancha o lugar (opcional)</span><input value={venue} onChange={(event) => setVenue(event.target.value)} maxLength={100} placeholder="Ej. Cancha del barrio" /></label>
      <div className="tournament-form-footer"><p>El sorteo y el calendario quedan guardados una vez creados. Podrás editar fecha, hora, cancha y resultados después.</p><button className="primary-button" type="submit" disabled={saving}><PlusIcon /> {saving ? "Programando…" : formatKey === "groups" ? "Sortear grupos y generar calendario" : "Generar calendario"} <ArrowUpRightIcon /></button></div>
    </form> : <div className="auxiliary-card"><span className="auxiliary-status"><span className="status-dot" /> FORMATO EN PREPARACIÓN</span><p>La generación automática de esta etapa está habilitada para liga todos contra todos. Este torneo usa otro formato; su calendario se agregará en una siguiente actualización.</p></div> : <>
      <div className="schedule-summary"><div><span className="section-kicker">CALENDARIO GUARDADO</span><strong>{playedCount} <i>/</i> {matchCount} <small>partidos jugados</small></strong></div><span>Los cambios se sincronizan con Supabase.</span></div>
      <section className="demo-panel schedule-standings" aria-labelledby="schedule-standings-title">
        <div className="demo-panel-heading"><div><span className="section-kicker">{formatKey === "groups" ? "FASE DE GRUPOS · CLASIFICACIÓN" : "LIGA · CLASIFICACIÓN"}</span><h2 id="schedule-standings-title">{formatKey === "groups" ? "Tablas por grupo" : "Tabla de posiciones"}</h2></div><span className="fixtures-count">{standings.length} inscritos</span></div>
        {formatKey === "groups" ? standingsByGroup.map((group) => <div className="standings-group" key={group.label}><h3>{group.label}</h3><StandingsTable standings={group.standings} competitorLabel={tournament?.participant_mode === "teams" ? "EQUIPO" : "PARTICIPANTE"} qualifierCount={tournament?.format_config.qualifiers_per_group} /></div>) : <StandingsTable standings={standings} competitorLabel={tournament?.participant_mode === "teams" ? "EQUIPO" : "PARTICIPANTE"} />}
      </section>
      {tournament?.participant_mode === "teams" && <section className="schedule-top-scorers" aria-labelledby="top-scorers-title"><div className="schedule-top-scorers-heading"><div><span className="section-kicker">ESTADÍSTICA INDIVIDUAL</span><h2 id="top-scorers-title">Tabla de goleadores</h2></div><span>{scorers.length} anotadores</span></div>{scorers.length ? <ol>{scorers.map((scorer, index) => <li key={scorer.key}><span className="scorer-rank">{String(index + 1).padStart(2, "0")}</span><strong>{scorer.name}</strong><span>{scorer.goals} {scorer.goals === 1 ? "gol" : "goles"}</span></li>)}</ol> : <p>Cuando registres autores de goles en los partidos, aquí aparecerá la clasificación.</p>}</section>}
      <div className="schedule-match-list">{matches.map((match) => {
        const editing = editingId === match.id;
        return <article className="schedule-match-card" key={match.id}>
          <div className="schedule-match-heading"><span>{match.date_label}</span><span>{match.scheduled_at ? formatDate(match.scheduled_at) : "Fecha por definir"}</span></div>
          <div className="schedule-match-teams"><strong>{match.home_team_name}</strong><span>{match.home_score === null ? "VS" : `${match.home_score} : ${match.away_score}`}</span><strong>{match.away_team_name}</strong></div>
          {editing ? <form className="schedule-edit-form" onSubmit={(event) => void saveMatch(event, match)}>
            <label className="tournament-field"><span>Fecha y hora</span><input type="datetime-local" value={draft.scheduledAt} onChange={(event) => setDraft((current) => ({ ...current, scheduledAt: event.target.value }))} /></label>
            <label className="tournament-field"><span>Cancha o lugar</span><input value={draft.venue} onChange={(event) => setDraft((current) => ({ ...current, venue: event.target.value }))} maxLength={100} placeholder="Sin asignar" /></label>
            <div className="score-edit-fields"><label className="tournament-field"><span>{match.home_team_name}</span><input type="number" min="0" max="99" inputMode="numeric" value={draft.homeGoals} onChange={(event) => setDraft((current) => ({ ...current, homeGoals: event.target.value }))} placeholder="Goles" /></label><span>:</span><label className="tournament-field"><span>{match.away_team_name}</span><input type="number" min="0" max="99" inputMode="numeric" value={draft.awayGoals} onChange={(event) => setDraft((current) => ({ ...current, awayGoals: event.target.value }))} placeholder="Goles" /></label></div>
            <div className="schedule-edit-actions"><button className="secondary-button" type="button" onClick={() => setEditingId(null)}>Cancelar</button><button className="primary-button" type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</button></div>
          </form> : <div className="schedule-match-footer"><span>{match.venue || "Cancha sin asignar"}</span><button type="button" onClick={() => beginEdit(match)}>{match.home_score === null ? "Editar / registrar resultado" : "Editar partido"} <ArrowUpRightIcon /></button></div>}
          <div className="match-clock-block">
            <button className="match-clock-toggle" type="button" aria-expanded={clockMatchId === match.id && clockOpen} onClick={() => {
              if (clockMatchId === match.id) setClockOpen((open) => !open);
              else { setClockMatchId(match.id); setClockOpen(true); }
            }}>
              {clockMatchId === match.id && clockOpen ? "Cerrar reloj" : "Abrir reloj de partido"}
            </button>
            {clockMatchId === match.id && <div hidden={!clockOpen}><MatchClock key={`${tournamentId}:${match.id}`} tournamentId={tournamentId} matchId={match.id} /></div>}
          </div>
          {tournament?.participant_mode === "teams" && <div className="match-goal-section"><div className="match-goal-heading"><strong>Goleadores</strong><button type="button" onClick={() => openGoalForm(match)} disabled={!match.home_entry_id || !match.away_entry_id || (!(scorerPlayers[match.home_entry_id]?.length) && !(scorerPlayers[match.away_entry_id]?.length))}>+ Agregar goleador</button></div>
            {(match.goals ?? []).length > 0 && <ul className="match-goal-list">{(match.goals ?? []).map((goal) => <li key={goal.id}><span>{goal.entry_id === match.home_entry_id ? match.home_team_name : match.away_team_name}: <strong>{goal.player_name}</strong>{goal.minute !== null ? <small> · {goal.minute}&apos;</small> : null}</span><button type="button" aria-label={`Quitar gol de ${goal.player_name}`} disabled={goalSaving} onClick={() => void removeGoal(match, goal.id)}>×</button></li>)}</ul>}
            {goalFormMatchId === match.id && <form className="goal-record-form" onSubmit={(event) => void recordGoal(event, match)}>
              <label className="tournament-field"><span>Equipo</span><select value={goalEntryId} onChange={(event) => { const id = event.target.value; setGoalEntryId(id); setGoalPlayerId(scorerPlayers[id]?.[0]?.id ?? ""); }}>{match.home_entry_id && scorerPlayers[match.home_entry_id]?.length ? <option value={match.home_entry_id}>{match.home_team_name}</option> : null}{match.away_entry_id && scorerPlayers[match.away_entry_id]?.length ? <option value={match.away_entry_id}>{match.away_team_name}</option> : null}</select></label>
              <label className="tournament-field"><span>¿Quién hizo el gol?</span><select value={goalPlayerId} onChange={(event) => setGoalPlayerId(event.target.value)} required><option value="">Selecciona un jugador</option>{(scorerPlayers[goalEntryId] ?? []).map((player) => <option key={player.id} value={player.id}>{player.jersey_number === null ? "" : `#${player.jersey_number} · `}{player.full_name}</option>)}</select></label>
              <label className="tournament-field"><span>Minuto (opcional)</span><input type="number" min="0" max="150" value={goalMinute} onChange={(event) => setGoalMinute(event.target.value)} placeholder="Ej. 23" /></label>
              <p className="goal-note">El marcador se conserva como lo registraste; aquí solo se anota quién hizo el gol.</p>
              <div className="goal-form-actions"><button type="button" className="secondary-button" onClick={() => setGoalFormMatchId(null)}>Cancelar</button><button className="primary-button" type="submit" disabled={goalSaving || !goalPlayerId}>{goalSaving ? "Guardando…" : "Registrar gol"}</button></div>
            </form>}
          </div>}
        </article>;
      })}</div>
    </>}
  </section>;
}

type MatchClockStage = "ready" | "running" | "paused" | "halftime" | "finished";

type SavedMatchClock = {
  durationMinutes: string;
  remainingSeconds: number;
  endAt: number | null;
  period: 1 | 2;
  stage: MatchClockStage;
  soundEnabled: boolean;
};

function MatchClock({ tournamentId, matchId }: { tournamentId: string; matchId: string }) {
  const storageKey = `fmc.match-clock.v1:${tournamentId}:${matchId}`;
  const [durationMinutes, setDurationMinutes] = useState("3");
  const [remainingSeconds, setRemainingSeconds] = useState(180);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [period, setPeriod] = useState<1 | 2>(1);
  const [stage, setStage] = useState<MatchClockStage>("ready");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [restored, setRestored] = useState(false);
  const whistleAudioRef = useRef<HTMLAudioElement | null>(null);
  const whistlePlayedForPeriod = useRef<1 | 2 | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const isValidDuration = Number.isInteger(Number(durationMinutes)) && Number(durationMinutes) >= 3 && Number(durationMinutes) <= 120;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const serialized = window.localStorage.getItem(storageKey);
        if (serialized) {
          const saved = JSON.parse(serialized) as Partial<SavedMatchClock>;
          const validStage = saved.stage === "ready" || saved.stage === "running" || saved.stage === "paused" || saved.stage === "halftime" || saved.stage === "finished";
          if (typeof saved.durationMinutes === "string" && Number(saved.durationMinutes) >= 3 && Number(saved.durationMinutes) <= 120 &&
              Number.isInteger(saved.remainingSeconds) && (saved.remainingSeconds ?? -1) >= 0 &&
              (saved.period === 1 || saved.period === 2) && validStage && typeof saved.soundEnabled === "boolean" &&
              (saved.endAt === null || (typeof saved.endAt === "number" && Number.isFinite(saved.endAt)))) {
            setDurationMinutes(saved.durationMinutes);
            setRemainingSeconds(saved.remainingSeconds!);
            setEndAt(saved.endAt ?? null);
            setPeriod(saved.period);
            setStage(saved.stage!);
            setSoundEnabled(saved.soundEnabled);
          }
        }
      } catch {
        // The clock still works if browser storage is unavailable or contains invalid data.
      }
      setRestored(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storageKey]);

  useEffect(() => {
    if (!restored) return;
    const saved: SavedMatchClock = { durationMinutes, remainingSeconds, endAt, period, stage, soundEnabled };
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(saved));
    } catch {
      // The clock continues to work for this visit if browser storage is unavailable.
    }
  }, [durationMinutes, endAt, period, remainingSeconds, restored, soundEnabled, stage, storageKey]);

  const requestWakeLock = useCallback(async () => {
    if (!("wakeLock" in navigator)) return;
    try {
      if (wakeLockRef.current && !wakeLockRef.current.released) return;
      const sentinel = await navigator.wakeLock.request("screen");
      wakeLockRef.current = sentinel;
      sentinel.addEventListener("release", () => {
        if (wakeLockRef.current === sentinel) wakeLockRef.current = null;
      }, { once: true });
    } catch {
      // Wake Lock is optional; some browsers or power-saving modes do not allow it.
    }
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && stage === "running") void requestWakeLock();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    if (stage === "running") void requestWakeLock();
    else if (wakeLockRef.current) {
      const sentinel = wakeLockRef.current;
      wakeLockRef.current = null;
      void sentinel.release().catch(() => undefined);
    }
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      const sentinel = wakeLockRef.current;
      wakeLockRef.current = null;
      if (sentinel) void sentinel.release().catch(() => undefined);
    };
  }, [requestWakeLock, stage]);

  useEffect(() => {
    if (!restored || stage !== "running" || endAt === null) return;
    const update = () => {
      const next = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemainingSeconds(next);
      if (next === 0) {
        setStage(period === 1 ? "halftime" : "finished");
        setEndAt(null);
        if (whistlePlayedForPeriod.current !== period) {
          whistlePlayedForPeriod.current = period;
          const whistleAudio = whistleAudioRef.current;
          if (soundEnabled && whistleAudio) playMatchWhistle(whistleAudio);
        }
      }
    };
    update();
    const interval = window.setInterval(update, 250);
    return () => window.clearInterval(interval);
  }, [endAt, period, restored, soundEnabled, stage]);

  function start() {
    if (!isValidDuration || stage === "finished") return;
    void requestWakeLock();
    if (stage === "halftime") {
      const nextPeriodDuration = Number(durationMinutes) * 60;
      setPeriod(2);
      whistlePlayedForPeriod.current = null;
      setRemainingSeconds(nextPeriodDuration);
      setEndAt(Date.now() + nextPeriodDuration * 1000);
      setStage("running");
      return;
    }
    if (remainingSeconds <= 0) return;
    setEndAt(Date.now() + remainingSeconds * 1000);
    setStage("running");
  }

  function pause() {
    if (endAt !== null) setRemainingSeconds(Math.max(0, Math.ceil((endAt - Date.now()) / 1000)));
    setStage("paused");
    setEndAt(null);
  }

  function reset() {
    if (!isValidDuration) return;
    whistleAudioRef.current?.pause();
    if (whistleAudioRef.current) whistleAudioRef.current.currentTime = 0;
    setStage("ready");
    setPeriod(1);
    whistlePlayedForPeriod.current = null;
    setEndAt(null);
    setRemainingSeconds(Number(durationMinutes) * 60);
  }

  function changeDuration(value: string) {
    setDurationMinutes(value);
    const duration = Number(value);
    if (Number.isInteger(duration) && duration >= 3 && duration <= 120) setRemainingSeconds(duration * 60);
  }

  function toggleSound() {
    const nextSoundState = !soundEnabled;
    setSoundEnabled(nextSoundState);
  }

  const displayTime = `${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(remainingSeconds % 60).padStart(2, "0")}`;
  const statusText = stage === "running" ? "EN JUEGO" : stage === "paused" ? "PAUSADO" : stage === "halftime" ? "DESCANSO · INICIA EL 2.º TIEMPO" : stage === "finished" ? "PARTIDO FINALIZADO" : "LISTO PARA INICIAR";
  const startLabel = stage === "halftime" ? "Iniciar 2.º tiempo" : stage === "paused" ? "Continuar" : "Iniciar 1.er tiempo";
  return <div className="match-clock" aria-label="Reloj de prueba del partido">
    <audio ref={whistleAudioRef} src="/sound/silbato.mp3" preload="auto" aria-hidden="true" />
    <div className="match-clock-copy"><span className="section-kicker">RELOJ DE PRUEBA · 3 MIN CADA TIEMPO</span><strong className={stage === "halftime" || stage === "finished" ? "match-clock-finished" : ""} aria-live="off">{displayTime}</strong><small>{period === 1 ? "PRIMER TIEMPO" : "SEGUNDO TIEMPO"} · {statusText}</small></div>
    <label className="match-clock-duration"><span>Duración por tiempo</span><span className="match-clock-duration-input"><input type="number" min="3" max="120" step="1" inputMode="numeric" value={durationMinutes} disabled={stage !== "ready"} aria-invalid={!isValidDuration} onChange={(event) => changeDuration(event.target.value)} onBlur={() => { if (!isValidDuration) changeDuration("3"); }} /><i>min</i></span></label>
    <div className="match-clock-actions">{stage === "running" ? <button type="button" className="secondary-button" onClick={pause}>Pausar</button> : <button type="button" className="primary-button" disabled={!isValidDuration || (remainingSeconds <= 0 && stage !== "halftime") || stage === "finished"} onClick={start}>{startLabel}</button>}<button type="button" className="secondary-button" onClick={reset} disabled={!isValidDuration}>Reiniciar partido</button><button className="secondary-button match-clock-sound" type="button" aria-pressed={soundEnabled} onClick={toggleSound}>{soundEnabled ? "Pitazo activado" : "Pitazo silenciado"}</button></div>
    <p>El periodo y el tiempo restante se guardan en este dispositivo. Mantén la pantalla activa para que suene el pitazo; el teléfono puede suspender el audio si lo bloqueas manualmente.</p>
  </div>;
}

function playMatchWhistle(audio: HTMLAudioElement | null) {
  if (!audio) return;
  audio.currentTime = 0;
  void audio.play().catch(() => undefined);
}

function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}
