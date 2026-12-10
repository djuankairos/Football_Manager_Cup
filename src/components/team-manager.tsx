"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PlusIcon, UsersIcon } from "@/components/icons";

type Player = { id: string; full_name: string; jersey_number: number | null; position: string | null };
type Team = { id: string; name: string; short_name: string | null; primary_color: string; secondary_color: string; players: Player[] };

export function TeamManager({ onBack }: { onBack: () => void }) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [jersey, setJersey] = useState("");
  const [position, setPosition] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const selected = teams.find((team) => team.id === selectedId) ?? null;

  const refresh = useCallback(async (preferId?: string) => {
    setLoading(true);
    try {
      const response = await fetch("/api/teams", { cache: "no-store" });
      const result = await response.json() as { teams?: Team[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudieron cargar los equipos.");
      const next = result.teams ?? [];
      setTeams(next);
      setSelectedId((current) => next.find((team) => team.id === (preferId || current))?.id ?? next[0]?.id ?? "");
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron cargar los equipos.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(timer); }, [refresh]);

  async function createTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch("/api/teams", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, shortName }) });
      const result = await response.json() as { team?: Team; error?: string };
      if (!response.ok || !result.team) throw new Error(result.error ?? "No se pudo guardar el equipo.");
      setName(""); setShortName(""); await refresh(result.team.id);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar el equipo."); }
    finally { setSaving(false); }
  }

  async function createPlayer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return; setSaving(true); setError("");
    try {
      const response = await fetch(`/api/teams/${selected.id}/players`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName: playerName, jerseyNumber: jersey, position }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar el jugador.");
      setPlayerName(""); setJersey(""); setPosition(""); await refresh(selected.id);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar el jugador."); }
    finally { setSaving(false); }
  }

  return (
    <section className="tournament-page" aria-labelledby="team-manager-title">
      <button className="demo-back" onClick={onBack}>← <span>Volver al inicio</span></button>
      <div className="tournament-page-heading"><span className="section-kicker">PLANTILLAS</span><h1 id="team-manager-title">Equipos y <em>jugadores</em></h1><p>Crea equipos y organiza sus plantillas. Cada equipo admite hasta 25 jugadores.</p></div>
      {error && <p className="tournament-form-error team-error" role="alert">{error}</p>}
      {loading ? <p className="demo-loading" role="status">Cargando equipos…</p> : (
        <div className="team-manager-grid">
          <div className="team-manager-column">
            <form className="tournament-form team-create-form" onSubmit={createTeam}>
              <h2>Nuevo equipo</h2>
              <label className="tournament-field"><span>Nombre del equipo</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder="Ej. Los Halcones" required /></label>
              <label className="tournament-field"><span>Nombre corto (opcional)</span><input value={shortName} onChange={(event) => setShortName(event.target.value)} maxLength={8} placeholder="HAL" /></label>
              <button className="primary-button" type="submit" disabled={saving}><PlusIcon /> Crear equipo</button>
            </form>
            <div className="team-list-panel"><div className="team-panel-heading"><h2>Mis equipos</h2><span>{teams.length}</span></div>
              {teams.length === 0 ? <p className="team-empty-copy">Aún no hay equipos. Crea uno para empezar a armar la plantilla.</p> : teams.map((team) => <button type="button" key={team.id} className={`team-select-card ${selectedId === team.id ? "team-select-active" : ""}`} onClick={() => setSelectedId(team.id)}><span className="team-badge" style={{ background: team.primary_color, borderColor: team.secondary_color }}>{team.short_name || team.name.slice(0, 2).toUpperCase()}</span><span className="team-select-copy"><strong>{team.name}</strong><small>{team.players.length} / 25 jugadores</small></span><span className="team-select-chevron">›</span></button>)}
            </div>
          </div>
          <div className="team-roster-panel">
            {selected ? <>
              <div className="roster-heading"><div><span className="section-kicker">PLANTILLA</span><h2>{selected.name}</h2></div><span>{selected.players.length} / 25</span></div>
              {selected.players.length === 0 ? <div className="roster-empty"><UsersIcon /><p>Agrega el primer jugador de este equipo.</p></div> : <div className="player-list">{selected.players.map((player) => <div className="player-row" key={player.id}><span className="player-number">{player.jersey_number ?? "—"}</span><span className="player-copy"><strong>{player.full_name}</strong><small>{player.position || "Sin posición"}</small></span></div>)}</div>}
              {selected.players.length < 25 && <form className="player-add-form" onSubmit={createPlayer}><h3>Agregar jugador</h3><label className="tournament-field"><span>Nombre completo</span><input value={playerName} onChange={(event) => setPlayerName(event.target.value)} maxLength={100} placeholder="Nombre del jugador" required /></label><div className="tournament-form-row"><label className="tournament-field"><span>Dorsal</span><input type="number" min="0" max="99" value={jersey} onChange={(event) => setJersey(event.target.value)} placeholder="Opcional" /></label><label className="tournament-field"><span>Posición</span><input value={position} onChange={(event) => setPosition(event.target.value)} maxLength={40} placeholder="Ej. Portero" /></label></div><button className="primary-button" type="submit" disabled={saving}><PlusIcon /> Agregar jugador</button></form>}
            </> : <div className="roster-empty"><UsersIcon /><p>Selecciona un equipo para ver su plantilla.</p></div>}
          </div>
        </div>
      )}
    </section>
  );
}
