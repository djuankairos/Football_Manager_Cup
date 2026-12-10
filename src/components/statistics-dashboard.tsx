"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRightIcon, ChartIcon, TrophyIcon, UsersIcon } from "@/components/icons";
import type { GlobalStatistics } from "@/lib/statistics";

const emptyStats: GlobalStatistics = {
  totals: { teams: 0, players: 0, participants: 0, tournaments: 0, activeTournaments: 0, completedTournaments: 0, matches: 0, playedMatches: 0, scheduledMatches: 0, goals: 0 },
  teamStandings: [],
  topScorers: [],
};

export function StatisticsDashboard({ onBack }: { onBack: () => void }) {
  const [statistics, setStatistics] = useState<GlobalStatistics>(emptyStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStatistics = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/statistics", { cache: "no-store" });
      const result = await response.json() as GlobalStatistics & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudieron cargar las estadísticas.");
      setStatistics(result);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron cargar las estadísticas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => { void loadStatistics(); }, 0); return () => window.clearTimeout(timer); }, [loadStatistics]);

  const { totals } = statistics;
  return (
    <section className="tournament-page statistics-page">
      <button className="demo-back" onClick={onBack}>← <span>Volver al inicio</span></button>
      <div className="tournament-page-heading statistics-heading">
        <span className="section-kicker">NÚMEROS QUE CUENTAN HISTORIAS</span>
        <h1>Centro de <em>estadísticas</em></h1>
        <p>Un resumen de tus equipos, torneos y resultados guardados.</p>
      </div>

      {error && <div className="statistics-error" role="alert"><span>{error}</span><button type="button" onClick={() => void loadStatistics()}>Reintentar</button></div>}
      {loading && <p className="demo-loading" role="status">Actualizando tus estadísticas…</p>}

      <div className="statistics-cards" aria-label="Resumen general">
        <article className="statistics-card"><span className="statistics-card-icon"><TrophyIcon /></span><span className="statistics-card-label">TORNEOS</span><strong>{totals.tournaments}</strong><small>{totals.activeTournaments} en curso · {totals.completedTournaments} finalizados</small></article>
        <article className="statistics-card"><span className="statistics-card-icon"><ChartIcon /></span><span className="statistics-card-label">PARTIDOS</span><strong>{totals.playedMatches}<i> / {totals.matches}</i></strong><small>{totals.scheduledMatches} pendientes de resultado</small></article>
        <article className="statistics-card"><span className="statistics-card-icon statistics-ball">●</span><span className="statistics-card-label">GOLES</span><strong>{totals.goals}</strong><small>Según resultados registrados</small></article>
        <article className="statistics-card"><span className="statistics-card-icon"><UsersIcon /></span><span className="statistics-card-label">PLANTILLA</span><strong>{totals.teams}<i> / {totals.players}</i></strong><small>Equipos y jugadores · {totals.participants} participantes individuales</small></article>
      </div>

      <section className="statistics-panel" aria-labelledby="statistics-standings-title">
        <div className="demo-panel-heading"><div><span className="section-kicker">RESULTADOS ACUMULADOS</span><h2 id="statistics-standings-title">Tabla general de equipos</h2></div><span className="fixtures-count">{statistics.teamStandings.length} equipos</span></div>
        {statistics.teamStandings.length ? <div className="standings-scroll"><table className="standings-table"><thead><tr><th scope="col">POS</th><th scope="col" className="team-col">EQUIPO</th><th scope="col">PJ</th><th scope="col">G</th><th scope="col">E</th><th scope="col">P</th><th scope="col">GF</th><th scope="col">GC</th><th scope="col">PTS</th></tr></thead><tbody>{statistics.teamStandings.map((team, index) => { const difference = team.goalsFor - team.goalsAgainst; return <tr key={team.key}><td><span className="position-number">{String(index + 1).padStart(2, "0")}</span></td><th scope="row" className="team-name-cell"><span className="team-crest">{team.name.split(" ").slice(0, 2).map((part) => part[0]).join("")}</span><span>{team.name}</span></th><td>{team.played}</td><td>{team.won}</td><td>{team.drawn}</td><td>{team.lost}</td><td>{team.goalsFor}</td><td>{team.goalsAgainst}</td><td className="points-cell">{team.points}{difference !== 0 && <small className="statistics-difference">{difference > 0 ? `+${difference}` : difference} DG</small>}</td></tr>; })}</tbody></table></div> : <div className="statistics-empty"><span className="statistics-empty-icon"><ChartIcon /></span><h3>Aún no hay resultados para comparar</h3><p>Cuando registres resultados en tus torneos, aquí verás los puntos y goles de cada equipo.</p><button className="secondary-button" type="button" onClick={onBack}>Volver al inicio <ArrowUpRightIcon /></button></div>}
      </section>

      <section className="schedule-top-scorers statistics-scorers" aria-labelledby="statistics-scorers-title">
        <div className="schedule-top-scorers-heading"><div><span className="section-kicker">GOLES REGISTRADOS POR JUGADOR</span><h2 id="statistics-scorers-title">Tabla de goleadores</h2></div><span>{statistics.topScorers.length} anotadores</span></div>
        {statistics.topScorers.length ? <ol>{statistics.topScorers.map((scorer, index) => <li key={scorer.key}><span className="scorer-rank">{String(index + 1).padStart(2, "0")}</span><strong>{scorer.name}{scorer.teamName && <small>{scorer.teamName}</small>}</strong><span>{scorer.goals} {scorer.goals === 1 ? "gol" : "goles"}</span></li>)}</ol> : <p>Al registrar quién hizo los goles en los partidos, aparecerán aquí los máximos anotadores.</p>}
      </section>
      <p className="statistics-note">Las tablas acumulan los resultados de todos tus torneos guardados. Cada torneo conserva además su propia clasificación.</p>
    </section>
  );
}
