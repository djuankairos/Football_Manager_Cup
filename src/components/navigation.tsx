"use client";

import { useState } from "react";
import { ChartIcon, GridIcon, HistoryIcon, MenuIcon, TrophyIcon, UsersIcon, UsersRoundIcon } from "@/components/icons";

const links = [
  { label: "Inicio", icon: GridIcon, view: "home" },
  { label: "Crear torneo", icon: TrophyIcon, view: "create" },
  { label: "Mis torneos", icon: GridIcon, view: "tournaments" },
  { label: "Equipos y jugadores", icon: UsersIcon, view: "teams" },
  { label: "Participantes", icon: UsersRoundIcon, view: "participants" },
  { label: "Estadísticas", icon: ChartIcon, view: "stats" },
  { label: "Historial", icon: HistoryIcon, view: "history" },
];

export type AuxiliarySection = "teams" | "participants" | "stats" | "history";
export type DashboardView = "home" | "demo" | "create" | "tournaments" | "tournament" | AuxiliarySection;

export function Sidebar({ activeView, onOpenDemo, onCreateTournament, onListTournaments, onOpenSection, onHome }: {
  activeView: DashboardView;
  onOpenDemo: () => void;
  onCreateTournament: () => void;
  onListTournaments: () => void;
  onOpenSection: (section: AuxiliarySection) => void;
  onHome: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="mobile-menu" aria-label="Abrir navegación" aria-expanded={open} onClick={() => setOpen(!open)}><MenuIcon /></button>
      {open && <button className="nav-scrim" aria-label="Cerrar navegación" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <a className="brand sidebar-brand" href="#inicio" onClick={(event) => { event.preventDefault(); onHome(); }}>
          <span className="brand-mark"><TrophyIcon /></span>
          <span className="brand-words"><strong>FOOTBALL</strong><span>MANAGER CUP</span></span>
        </a>
        <div className="nav-label">MENÚ PRINCIPAL</div>
        <nav aria-label="Navegación principal" className="side-links">
          {links.map(({ label, icon: Icon, view }) => {
            const active = activeView === view || (view === "tournaments" && activeView === "tournament");
            return <a key={label} href={label === "Inicio" ? "#inicio" : `#${label.toLowerCase().replaceAll(" ", "-")}`} className={`side-link ${active ? "side-link-active" : ""}`} aria-current={active ? "page" : undefined} onClick={(event) => {
              setOpen(false);
              if (label === "Inicio") { event.preventDefault(); onHome(); }
              if (label === "Crear torneo") { event.preventDefault(); onCreateTournament(); }
              if (label === "Mis torneos") { event.preventDefault(); onListTournaments(); }
              if (label === "Equipos y jugadores") { event.preventDefault(); onOpenSection("teams"); }
              if (label === "Participantes") { event.preventDefault(); onOpenSection("participants"); }
              if (label === "Estadísticas") { event.preventDefault(); onOpenSection("stats"); }
              if (label === "Historial") { event.preventDefault(); onOpenSection("history"); }
            }}>
              <Icon /> <span>{label}</span>
            </a>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-rule" />
          <button className="sidebar-demo-button" onClick={() => { setOpen(false); onOpenDemo(); }}>Ver torneo de muestra</button>
          <span className="version-tag">TU PRÓXIMA TEMPORADA<br/><strong>COMIENZA AQUÍ</strong></span>
          <span className="sidebar-version">FMC · TEMPORADA 01</span>
        </div>
      </aside>
    </>
  );
}
