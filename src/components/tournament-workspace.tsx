"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRightIcon, PlusIcon, TrophyIcon, UsersIcon, UsersRoundIcon } from "@/components/icons";
import { TournamentCalendar } from "@/components/tournament-calendar";

type TeamOption = { id: string; name: string; short_name: string | null; primary_color: string; secondary_color: string; players: { id: string }[] };
type ParticipantOption = { id: string; name: string; participant_type: string };
type TournamentDetails = { id: string; name: string; sport: string; participant_mode: "teams" | "individuals"; format_key: string; format_config: { group_count?: number; qualifiers_per_group?: number }; status: string };
type Entry = { id: string; team_id?: string; participant_id?: string; team?: TeamOption | null; participant?: ParticipantOption | null };
type LoadResult = { tournament?: TournamentDetails; entries?: Entry[]; available?: (TeamOption | ParticipantOption)[]; hasSchedule?: boolean; error?: string };

export function TournamentWorkspace({ tournamentId, onBack }: { tournamentId: string; onBack: () => void }) {
  const [tournament, setTournament] = useState<TournamentDetails | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [available, setAvailable] = useState<(TeamOption | ParticipantOption)[]>([]);
  const [hasSchedule, setHasSchedule] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const isTeams = tournament?.participant_mode === "teams";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/tournaments/${tournamentId}/entries`, { cache: "no-store" });
      const result = await response.json() as LoadResult;
      if (!response.ok || !result.tournament) throw new Error(result.error ?? "No se pudo abrir el torneo.");
      setTournament(result.tournament); setEntries(result.entries ?? []); setAvailable(result.available ?? []); setHasSchedule(result.hasSchedule ?? false); setSelected([]); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo abrir el torneo."); }
    finally { setLoading(false); }
  }, [tournamentId]);

  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);

  if (calendarOpen && tournament) return <TournamentCalendar tournamentId={tournamentId} tournamentName={tournament.name} sport={tournament.sport} formatKey={tournament.format_key} onBack={() => setCalendarOpen(false)} />;

  function toggle(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  async function addSelected() {
    if (!selected.length) return;
    setSaving(true); setError("");
    try {
      const response = await fetch(`/api/tournaments/${tournamentId}/entries`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ entityIds: selected }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudieron inscribir.");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudieron inscribir."); }
    finally { setSaving(false); }
  }

  const heading = tournament?.participant_mode === "teams" ? "Equipos inscritos" : "Participantes inscritos";
  return <section className="tournament-page" aria-labelledby="tournament-workspace-title">
    <button className="demo-back" onClick={onBack}>← <span>Volver a mis torneos</span></button>
    {loading && !tournament ? <p className="demo-loading" role="status">Abriendo torneo…</p> : tournament ? <>
      <div className="tournament-page-heading"><span className="section-kicker">{tournament.sport} · {tournament.participant_mode === "teams" ? "POR EQUIPOS" : "INDIVIDUAL"}</span><h1 id="tournament-workspace-title">{tournament.name.split(" ").slice(0, -1).join(" ")} <em>{tournament.name.split(" ").at(-1)}</em></h1><p>Formato: {formatLabel(tournament.format_key)} · {entries.length} {isTeams ? (entries.length === 1 ? "equipo inscrito" : "equipos inscritos") : (entries.length === 1 ? "participante inscrito" : "participantes inscritos")}</p></div>
      {error && <p className="tournament-form-error team-error" role="alert">{error}</p>}
      {hasSchedule && <p className="workspace-registration-lock" role="note">La inscripción se cerró porque el torneo ya tiene partidos programados. Así protegemos el fixture y evitamos que un equipo quede sin jugar.</p>}
      <div className={`tournament-workspace-grid ${hasSchedule ? "workspace-locked" : ""}`}>
        <div className="workspace-entries"><div className="team-panel-heading"><h2>{heading}</h2><span>{entries.length}</span></div>
          {entries.length ? entries.map((entry) => isTeams && entry.team ? <article className="workspace-entry" key={entry.id}><span className="team-badge" style={{ background: entry.team.primary_color, borderColor: entry.team.secondary_color }}>{entry.team.short_name || entry.team.name.slice(0, 2).toUpperCase()}</span><span className="player-copy"><strong>{entry.team.name}</strong><small>{entry.team.players.length} jugadores en plantilla</small></span></article> : !isTeams && entry.participant ? <article className="workspace-entry" key={entry.id}><span className="participant-avatar"><UsersRoundIcon /></span><span className="player-copy"><strong>{entry.participant.name}</strong><small>{participantLabel(entry.participant.participant_type)}</small></span></article> : null) : <div className="roster-empty"><TrophyIcon /><p>Aún no has inscrito {isTeams ? "equipos" : "participantes"}.</p></div>}
        </div>
        {!hasSchedule && <div className="workspace-available"><div className="team-panel-heading"><h2>Agregar desde tu lista</h2><span>{available.length}</span></div>
          {available.length ? <>
            <div className="available-list">{available.map((item) => <label className="available-option" key={item.id}><input type="checkbox" checked={selected.includes(item.id)} onChange={() => toggle(item.id)} /><span className="available-option-icon">{isTeams ? <UsersIcon /> : <UsersRoundIcon />}</span><span className="player-copy"><strong>{isTeams ? (item as TeamOption).name : (item as ParticipantOption).name}</strong><small>{isTeams ? `${(item as TeamOption).players.length} jugadores en plantilla` : participantLabel((item as ParticipantOption).participant_type)}</small></span></label>)}</div>
            <div className="available-footer"><p>{selected.length ? `${selected.length} seleccionados` : "Selecciona los que quieres inscribir"}</p><button className="primary-button" type="button" disabled={!selected.length || saving} onClick={() => void addSelected()}><PlusIcon /> {saving ? "Agregando…" : "Agregar al torneo"} <ArrowUpRightIcon /></button></div>
          </> : <div className="roster-empty"><span className="section-kicker">LISTA VACÍA</span><p>{isTeams ? "Primero crea equipos en Equipos y jugadores." : "Primero registra competidores en Participantes."}</p></div>}
        </div>}
      </div>
      <div className="workspace-calendar-action"><div><span className="section-kicker">SIGUIENTE PASO</span><p>Programa enfrentamientos, fecha, hora y cancha.</p></div><button type="button" className="primary-button" onClick={() => setCalendarOpen(true)}><TrophyIcon /> Calendario y partidos <ArrowUpRightIcon /></button></div>
      {loading && tournament && <p className="demo-loading" role="status">Actualizando torneo…</p>}
    </> : null}
  </section>;
}

function formatLabel(format: string): string { return ({ league: "Liga a una vuelta", league_home_away: "Liga a dos vueltas · ida y vuelta", single_elimination: "Eliminación directa", groups: "Fase de grupos" } as Record<string, string>)[format] ?? "Formato personalizado"; }
function participantLabel(type: string): string { return ({ person: "Persona", marble: "Canica", car: "Carro", racer: "Corredor", custom: "Personalizado" } as Record<string, string>)[type] ?? "Participante"; }
