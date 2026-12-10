"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowUpRightIcon, HistoryIcon, TrophyIcon } from "@/components/icons";

type Game = {
  id: string;
  round: number;
  date: string;
  home: string;
  away: string;
  homeGoals: number | null;
  awayGoals: number | null;
};

type Standing = {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
};

const teams = ["Atlético Norte", "Real Cantera", "Deportivo Sol", "Unión Central"];

const initials = (team: string) => team.split(" ").slice(0, 2).map((word) => word[0]).join("");

function calculateStandings(games: Game[]): Standing[] {
  const table = new Map<string, Standing>(teams.map((team) => [team, {
    team, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0,
  }]));

  for (const game of games) {
    if (game.homeGoals === null || game.awayGoals === null) continue;
    const home = table.get(game.home);
    const away = table.get(game.away);
    if (!home || !away) continue;
    home.played += 1;
    away.played += 1;
    home.goalsFor += game.homeGoals;
    home.goalsAgainst += game.awayGoals;
    away.goalsFor += game.awayGoals;
    away.goalsAgainst += game.homeGoals;
    if (game.homeGoals > game.awayGoals) {
      home.won += 1; home.points += 3; away.lost += 1;
    } else if (game.homeGoals < game.awayGoals) {
      away.won += 1; away.points += 3; home.lost += 1;
    } else {
      home.drawn += 1; home.points += 1; away.drawn += 1; away.points += 1;
    }
  }

  return [...table.values()].sort((a, b) =>
    b.points - a.points ||
    (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) ||
    b.goalsFor - a.goalsFor ||
    a.team.localeCompare(b.team, "es"),
  );
}

export function DemoTournament({ onBack }: { onBack: () => void }) {
  const [games, setGames] = useState<Game[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [score, setScore] = useState({ home: "", away: "" });
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const standings = useMemo(() => calculateStandings(games), [games]);
  const playedCount = games.filter((game) => game.homeGoals !== null).length;
  const totalGoals = games.reduce((sum, game) => sum + (game.homeGoals ?? 0) + (game.awayGoals ?? 0), 0);

  useEffect(() => {
    let active = true;
    void fetch("/api/demo", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { matches?: Game[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "No se pudo cargar el torneo guardado.");
        if (active) setGames(result.matches ?? []);
      })
      .catch((cause: unknown) => {
        if (active) setLoadError(cause instanceof Error ? cause.message : "No se pudo cargar el torneo guardado.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function beginEditing(game: Game) {
    setEditingId(game.id);
    setScore({ home: game.homeGoals?.toString() ?? "", away: game.awayGoals?.toString() ?? "" });
    setError("");
  }

  async function saveScore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const homeGoals = Number(score.home);
    const awayGoals = Number(score.away);
    if (!editingId || score.home === "" || score.away === "" || !Number.isInteger(homeGoals) || !Number.isInteger(awayGoals) || homeGoals < 0 || awayGoals < 0 || homeGoals > 99 || awayGoals > 99) {
      setError("Ingresa dos marcadores entre 0 y 99.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/demo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingId, homeGoals, awayGoals }),
      });
      const result = await response.json() as { match?: Game; error?: string };
      if (!response.ok || !result.match) throw new Error(result.error ?? "No se pudo guardar el resultado.");
      setGames((current) => current.map((game) => game.id === editingId ? result.match! : game));
      setEditingId(null);
      setScore({ home: "", away: "" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el resultado.");
    } finally {
      setSaving(false);
    }
  }

  function cancelEditing() {
    setEditingId(null);
    setScore({ home: "", away: "" });
    setError("");
  }

  return (
    <section className="demo-content" aria-labelledby="demo-title">
      <button className="demo-back" onClick={onBack}>← <span>Volver al inicio</span></button>
      <div className="demo-title-row">
        <div>
          <div className="demo-eyebrow"><span className="status-dot" /> TORNEO DE EJEMPLO · SOLO DEMOSTRACIÓN</div>
          <h1 id="demo-title">Copa <em>Nocturna</em></h1>
          <p className="demo-subtitle">Fútbol 5 <span>·</span> Liga a una vuelta <span>·</span> Grupo único</p>
          <p className="demo-subtitle">Muestra interactiva: los marcadores editados aquí son temporales y no se guardan en tus torneos.</p>
        </div>
        <div className="demo-season-mark"><TrophyIcon /><span>FMC<br/><strong>2026</strong></span></div>
      </div>

      {loadError && <div className="demo-load-error" role="alert">{loadError} <button onClick={() => window.location.reload()}>Reintentar</button></div>}
      {loading && <p className="demo-loading" role="status">Cargando el torneo de muestra…</p>}
      <div className="demo-metrics">
        <article className="demo-metric"><span>EQUIPOS</span><strong>04</strong><small>competidores</small></article>
        <article className="demo-metric"><span>PARTIDOS</span><strong>{String(games.length).padStart(2, "0")}</strong><small>todos contra todos</small></article>
        <article className="demo-metric"><span>JUGADOS</span><strong>{String(playedCount).padStart(2, "0")}</strong><small>{games.length - playedCount} por jugar</small></article>
        <article className="demo-metric"><span>GOLES</span><strong>{String(totalGoals).padStart(2, "0")}</strong><small>en la competición</small></article>
      </div>

      <div className="demo-panels">
        <section className="demo-panel standings-panel" aria-labelledby="standings-title">
          <div className="demo-panel-heading"><div><span className="section-kicker">FASE DE LIGA · GRUPO A</span><h2 id="standings-title">Tabla de posiciones</h2></div><span className="demo-live-tag"><span className="status-dot"/> EN CURSO</span></div>
          <div className="standings-scroll">
            <table className="standings-table">
              <thead><tr><th scope="col">POS</th><th scope="col" className="team-col">EQUIPO</th><th scope="col">PJ</th><th scope="col">G</th><th scope="col">E</th><th scope="col">P</th><th scope="col">GF</th><th scope="col">GC</th><th scope="col">DG</th><th scope="col">PTS</th></tr></thead>
              <tbody>{standings.map((row, index) => {
                const difference = row.goalsFor - row.goalsAgainst;
                return <tr key={row.team}>
                  <td><span className={`position-number ${index < 2 ? "position-qualified" : ""}`}>{String(index + 1).padStart(2, "0")}</span></td>
                  <th scope="row" className="team-name-cell"><span className="team-crest">{initials(row.team)}</span><span>{row.team}</span></th>
                  <td>{row.played}</td><td>{row.won}</td><td>{row.drawn}</td><td>{row.lost}</td><td>{row.goalsFor}</td><td>{row.goalsAgainst}</td>
                  <td className={difference > 0 ? "positive-difference" : difference < 0 ? "negative-difference" : ""}>{difference > 0 ? `+${difference}` : difference}</td>
                  <td className="points-cell">{row.points}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>
          <div className="standings-legend"><span><i className="legend-dot"/> Zona de clasificación</span><span>PJ partidos · GF goles a favor · DG diferencia</span></div>
        </section>

        <section className="demo-panel fixtures-panel" aria-labelledby="fixtures-title">
          <div className="demo-panel-heading"><div><span className="section-kicker">CALENDARIO DEL TORNEO</span><h2 id="fixtures-title">Partidos</h2></div><span className="fixtures-count">{playedCount}<i> / </i>{games.length}</span></div>
          <div className="fixture-list">
            {games.map((game) => {
              const complete = game.homeGoals !== null && game.awayGoals !== null;
              const editing = editingId === game.id;
              return <article className={`fixture-card ${complete ? "fixture-complete" : ""}`} key={game.id}>
                <div className="fixture-meta"><span>JORNADA {game.round}</span><span>{game.date}</span></div>
                <div className="fixture-teams">
                  <span className="fixture-team"><i className="fixture-crest">{initials(game.home)}</i>{game.home}</span>
                  {editing ? <form className="score-editor" onSubmit={saveScore}>
                    <input aria-label={`Goles de ${game.home}`} type="number" inputMode="numeric" min="0" max="99" value={score.home} onChange={(event) => setScore((current) => ({ ...current, home: event.target.value }))}/>
                    <span>:</span>
                    <input aria-label={`Goles de ${game.away}`} type="number" inputMode="numeric" min="0" max="99" value={score.away} onChange={(event) => setScore((current) => ({ ...current, away: event.target.value }))}/>
                    <button className="score-save" type="submit" aria-label="Guardar marcador" disabled={saving}>{saving ? "…" : "✓"}</button>
                  </form> : <strong className={`fixture-score ${complete ? "" : "fixture-pending"}`}>{complete ? `${game.homeGoals} : ${game.awayGoals}` : "VS"}</strong>}
                  <span className="fixture-team fixture-away"><i className="fixture-crest">{initials(game.away)}</i>{game.away}</span>
                </div>
                {editing ? <div className="score-editor-footer"><span aria-live="polite">{error}</span><button onClick={cancelEditing} type="button">Cancelar</button></div> : <div className="fixture-actions"><span className={complete ? "result-recorded" : "result-pending"}>{complete ? "RESULTADO REGISTRADO" : "PENDIENTE"}</span><button onClick={() => beginEditing(game)}>{complete ? "Editar" : "Registrar resultado"} <ArrowUpRightIcon/></button></div>}
              </article>;
            })}
          </div>
          <div className="demo-local-note"><HistoryIcon/><span>Resultados guardados en Supabase y disponibles en tus otros dispositivos.</span></div>
        </section>
      </div>
      <footer className="demo-footer"><span>FOOTBALL MANAGER CUP</span><span>TORNEO DE PRUEBA · RESULTADOS SINCRONIZADOS</span></footer>
    </section>
  );
}
