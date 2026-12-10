"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRightIcon, PlusIcon, TrophyIcon } from "@/components/icons";

export type TournamentSummary = {
  id: string;
  name: string;
  sport: string;
  participant_mode: "teams" | "individuals";
  format_key: string;
  status: string;
  starts_at: string | null;
  created_at: string;
};

type TournamentFormProps = {
  onBack: () => void;
  onCreated: () => void;
};

const formats = [
  { value: "league", label: "Liga a una vuelta" },
  { value: "league_home_away", label: "Liga a dos vueltas · ida y vuelta" },
  { value: "groups", label: "Fase de grupos" },
];

export function CreateTournament({ onBack, onCreated }: TournamentFormProps) {
  const [name, setName] = useState("");
  const [sport, setSport] = useState("Fútbol 5");
  const [customSport, setCustomSport] = useState("");
  const [participantMode, setParticipantMode] = useState<"teams" | "individuals">("teams");
  const [formatKey, setFormatKey] = useState("league");
  const [groupCount, setGroupCount] = useState("4");
  const [qualifiersPerGroup, setQualifiersPerGroup] = useState("2");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selectedSport = sport === "Otro" ? customSport.trim() : sport;
    if (!name.trim() || !selectedSport) {
      setError("Completa el nombre y el deporte para guardar el torneo.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const formatConfig = formatKey === "groups"
        ? { group_count: Number(groupCount), qualifiers_per_group: Number(qualifiersPerGroup) }
        : {};
      const response = await fetch("/api/tournaments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, sport: selectedSport, participantMode, formatKey, formatConfig }),
      });
      const result = await response.json() as { error?: string; tournament?: TournamentSummary };
      if (!response.ok || !result.tournament) {
        throw new Error(result.error ?? "No se pudo guardar el torneo.");
      }
      onCreated();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el torneo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="tournament-page" aria-labelledby="create-tournament-title">
      <button className="demo-back" onClick={onBack}>← <span>Volver</span></button>
      <div className="tournament-page-heading">
        <span className="section-kicker">NUEVA COMPETICIÓN</span>
        <h1 id="create-tournament-title">Crea tu <em>torneo</em></h1>
        <p>Elige un nombre y un formato. Tu torneo quedará guardado para continuar después.</p>
      </div>

      <form className="tournament-form" onSubmit={submit}>
        <label className="tournament-field">
          <span>Nombre del torneo</span>
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder="Ej. Copa del Barrio" required />
        </label>

        <div className="tournament-form-row">
          <label className="tournament-field">
            <span>Deporte o juego</span>
            <select value={sport} onChange={(event) => setSport(event.target.value)}>
              <option>Fútbol 5</option>
              <option>Fútbol 7</option>
              <option>Fútbol 11</option>
              <option>Canicas</option>
              <option>Carros</option>
              <option>Carreras</option>
              <option>Otro</option>
            </select>
          </label>
          <label className="tournament-field">
            <span>Participación</span>
            <select value={participantMode} onChange={(event) => setParticipantMode(event.target.value as "teams" | "individuals")}>
              <option value="teams">Por equipos</option>
              <option value="individuals">Individual</option>
            </select>
          </label>
        </div>

        {sport === "Otro" && (
          <label className="tournament-field">
            <span>Nombre del deporte o juego</span>
            <input value={customSport} onChange={(event) => setCustomSport(event.target.value)} maxLength={60} placeholder="Escribe el juego" required />
          </label>
        )}

        <label className="tournament-field">
          <span>Formato inicial</span>
          <select value={formatKey} onChange={(event) => setFormatKey(event.target.value)}>
            {formats.map((format) => <option key={format.value} value={format.value}>{format.label}</option>)}
          </select>
        </label>

        {formatKey === "groups" && <div className="tournament-form-row">
          <label className="tournament-field">
            <span>Número de grupos</span>
            <input type="number" min="2" max="16" value={groupCount} onChange={(event) => setGroupCount(event.target.value)} required />
          </label>
          <label className="tournament-field">
            <span>Clasificados por grupo</span>
            <input type="number" min="1" max="8" value={qualifiersPerGroup} onChange={(event) => setQualifiersPerGroup(event.target.value)} required />
          </label>
        </div>}

        {error && <p className="tournament-form-error" role="alert">{error}</p>}
        <div className="tournament-form-footer">
          <p>El torneo se guarda en Supabase. Después podrás inscribir competidores y programar sus partidos desde el detalle.</p>
          <button className="primary-button" type="submit" disabled={saving}>
            <PlusIcon /> {saving ? "Guardando…" : "Crear torneo"} <ArrowUpRightIcon />
          </button>
        </div>
      </form>
    </section>
  );
}

export function MyTournaments({ onBack, onCreate, onOpenDemo, onOpen }: { onBack: () => void; onCreate: () => void; onOpenDemo: () => void; onOpen: (tournament: TournamentSummary) => void }) {
  const [tournaments, setTournaments] = useState<TournamentSummary[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void fetch("/api/tournaments", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { tournaments?: TournamentSummary[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "No se pudieron cargar tus torneos.");
        if (active) setTournaments(result.tournaments ?? []);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "No se pudieron cargar tus torneos.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <section className="tournament-page" aria-labelledby="my-tournaments-title">
      <button className="demo-back" onClick={onBack}>← <span>Volver al inicio</span></button>
      <div className="tournament-page-heading tournament-list-heading">
        <div>
          <span className="section-kicker">TU COLECCIÓN</span>
          <h1 id="my-tournaments-title">Mis <em>torneos</em></h1>
          <p>Tus competiciones guardadas en un solo lugar.</p>
        </div>
        <button className="primary-button" onClick={onCreate}><PlusIcon /> Crear torneo <ArrowUpRightIcon /></button>
      </div>

      {loading && <p className="demo-loading" role="status">Cargando tus torneos…</p>}
      {error && <p className="demo-load-error" role="alert">{error}</p>}
      {!loading && !error && tournaments.length === 0 && (
        <div className="tournament-empty">
          <span className="tournament-empty-icon"><TrophyIcon /></span>
          <h2>Aún no tienes torneos</h2>
          <p>Crea el primero o explora la muestra para conocer la pantalla de partidos.</p>
          <div>
            <button className="primary-button" onClick={onCreate}><PlusIcon /> Crear mi primer torneo</button>
            <button className="secondary-button" onClick={onOpenDemo}>Ver torneo de muestra</button>
          </div>
        </div>
      )}
      <div className="tournament-list">
        {tournaments.map((tournament) => (
          <button type="button" className="tournament-list-card" key={tournament.id} onClick={() => onOpen(tournament)} aria-label={`Abrir torneo ${tournament.name}`}>
            <span className="tournament-list-icon"><TrophyIcon /></span>
            <div className="tournament-list-copy">
              <h2>{tournament.name}</h2>
              <p>{tournament.sport} <span>·</span> {tournament.participant_mode === "teams" ? "Por equipos" : "Individual"}</p>
              <small>{formatLabel(tournament.format_key)}</small>
            </div>
            <span className="tournament-status">{tournament.status === "draft" ? "BORRADOR" : tournament.status.toUpperCase()}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function formatLabel(format: string): string {
  return formats.find((item) => item.value === format)?.label ?? (format === "single_elimination" ? "Eliminación directa" : "Formato personalizado");
}
