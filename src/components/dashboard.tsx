"use client";

import { useState } from "react";
import { ArrowUpRightIcon, ChartIcon, GridIcon, PlusIcon, TrophyIcon, UsersIcon, UsersRoundIcon } from "@/components/icons";
import { PinGate } from "@/components/pin-gate";
import { Sidebar, type AuxiliarySection, type DashboardView } from "@/components/navigation";
import { DemoTournament } from "@/components/demo-tournament";
import { CreateTournament, MyTournaments } from "@/components/tournament-manager";
import { TeamManager } from "@/components/team-manager";
import { ParticipantsManager } from "@/components/participants-manager";
import { StatisticsDashboard } from "@/components/statistics-dashboard";
import { TournamentWorkspace } from "@/components/tournament-workspace";
import type { TournamentSummary } from "@/components/tournament-manager";

const shortcuts = [
  { title: "Crear torneo", subtitle: "Da forma a tu próxima competición", icon: TrophyIcon, href: "#crear-torneo", number: "01" },
  { title: "Mis torneos", subtitle: "Continúa donde lo dejaste", icon: GridIcon, href: "#mis-torneos", number: "02" },
  { title: "Equipos y jugadores", subtitle: "Organiza tu plantilla", icon: UsersIcon, href: "#equipos-y-jugadores", number: "03" },
  { title: "Participantes", subtitle: "Gestiona tus competidores", icon: UsersRoundIcon, href: "#participantes", number: "04" },
  { title: "Estadísticas", subtitle: "Números que cuentan historias", icon: ChartIcon, href: "#estadísticas", number: "05" },
  { title: "Historial", subtitle: "Cada torneo deja su huella", icon: GridIcon, href: "#historial", number: "06" },
];

export function Dashboard({ initialUnlocked }: { initialUnlocked: boolean }) {
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [activeView, setActiveView] = useState<DashboardView>("home");
  const [selectedTournament, setSelectedTournament] = useState<TournamentSummary | null>(null);
  if (!unlocked) return <PinGate onUnlock={() => setUnlocked(true)} />;
  const openDemo = () => setActiveView("demo");
  const goHome = () => setActiveView("home");
  const openCreate = () => setActiveView("create");
  const openTournaments = () => setActiveView("tournaments");
  const openTournament = (tournament: TournamentSummary) => { setSelectedTournament(tournament); setActiveView("tournament"); };
  const openSection = (section: AuxiliarySection) => setActiveView(section);
  const auxiliaryContent: Record<AuxiliarySection, { label: string; title: string; description: string; next: string }> = {
    teams: { label: "EQUIPOS Y JUGADORES", title: "Equipos y jugadores", description: "Aquí podrás organizar equipos, colores y plantillas de hasta 25 jugadores.", next: "La gestión de equipos y jugadores será el siguiente módulo." },
    participants: { label: "PARTICIPANTES", title: "Participantes", description: "Aquí podrás registrar competidores individuales para canicas, carros, carreras y otros juegos.", next: "El registro de participantes se habilitará en el siguiente módulo." },
    stats: { label: "ESTADÍSTICAS", title: "Estadísticas", description: "Aquí se reunirán los resultados, puntos, goles y récords de tus competiciones.", next: "Las estadísticas se activarán al conectar partidos y resultados a tus torneos." },
    history: { label: "HISTORIAL", title: "Historial", description: "Aquí se conservarán los torneos finalizados, sus resultados y sus campeones.", next: "El historial aparecerá cuando puedas finalizar torneos." },
  };
  const labels: Record<typeof activeView, string> = {
    home: "INICIO", demo: "TORNEO DE MUESTRA", create: "CREAR TORNEO", tournaments: "MIS TORNEOS",
    tournament: "DETALLE DEL TORNEO", teams: "EQUIPOS Y JUGADORES", participants: "PARTICIPANTES",
    stats: "ESTADÍSTICAS", history: "HISTORIAL",
  };
  const currentLabel = labels[activeView];
  return (
    <div className="app-shell" id="inicio">
      <Sidebar activeView={activeView} onOpenDemo={openDemo} onCreateTournament={openCreate} onListTournaments={openTournaments} onOpenSection={openSection} onHome={goHome} />
      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb"><span>ESPACIO PERSONAL</span><span className="breadcrumb-slash">/</span><strong>{currentLabel}</strong></div>
          <div className="profile-area"><span className="season-pill"><span className="status-dot" /> TEMPORADA 01</span><span className="profile-avatar">M</span></div>
        </header>
        {activeView === "participants" ? <ParticipantsManager onBack={goHome} /> :
          activeView === "teams" ? <TeamManager onBack={goHome} /> :
          activeView === "demo" ? <DemoTournament onBack={goHome} /> :
          activeView === "create" ? <CreateTournament onBack={goHome} onCreated={openTournaments} /> :
          activeView === "tournaments" ? <MyTournaments onBack={goHome} onCreate={openCreate} onOpenDemo={openDemo} onOpen={openTournament} /> :
          activeView === "tournament" && selectedTournament ? <TournamentWorkspace tournamentId={selectedTournament.id} onBack={openTournaments} /> :
          activeView === "stats" ? <StatisticsDashboard onBack={goHome} /> :
          activeView === "history" ? <AuxiliaryPage section={auxiliaryContent[activeView]} onBack={goHome} /> :
          <div className="dashboard-content">
          <section className="hero-card">
            <div className="hero-art" aria-hidden="true"><div className="hero-orbit hero-orbit-one"/><div className="hero-orbit hero-orbit-two"/><div className="hero-star">✳</div><div className="hero-star hero-star-small">✦</div><div className="hero-ball"><span /></div><div className="hero-art-caption">EST. MMXXIV&nbsp; · &nbsp;LA COMPETICIÓN COMIENZA</div></div>
            <div className="hero-content">
              <div className="eyebrow"><span className="eyebrow-line" /> TU CASA DEL DEPORTE</div>
              <h1>Cada torneo<br/>tiene <em>una historia.</em></h1>
              <p>Diseña la competición. Reúne a tu gente.<br className="desktop-break"/> Haz que cada partido cuente.</p>
              <button type="button" className="primary-button" onClick={openCreate}><PlusIcon /> Crear un torneo <ArrowUpRightIcon /></button>
              <button type="button" className="hero-demo-link" onClick={openDemo}>Ver torneo de muestra</button>
            </div>
            <div className="hero-index"><span>01</span> / 06</div>
          </section>

          <section className="welcome-strip" aria-label="Bienvenida"><div className="welcome-icon">✦</div><p>Bienvenido a tu centro de competición. <strong>Tu próxima temporada empieza aquí.</strong></p><span className="welcome-rule" /></section>

          <section className="section-block" aria-labelledby="space-heading">
            <div className="section-heading"><div><span className="section-kicker">TODO EN UN SOLO LUGAR</span><h2 id="space-heading">Tu espacio de juego</h2></div><span className="section-count">01 <i>/</i> 06</span></div>
            <div className="shortcut-grid">
              {shortcuts.map(({ title, subtitle, icon: Icon, href, number }) => (
                <a className="shortcut-card" href={href} key={title} onClick={(event) => {
                  if (title === "Crear torneo") { event.preventDefault(); openCreate(); }
                  if (title === "Mis torneos") { event.preventDefault(); openTournaments(); }
                  if (title === "Equipos y jugadores") { event.preventDefault(); openSection("teams"); }
                  if (title === "Participantes") { event.preventDefault(); openSection("participants"); }
                  if (title === "Estadísticas") { event.preventDefault(); openSection("stats"); }
                  if (title === "Historial") { event.preventDefault(); openSection("history"); }
                }}>
                  <span className="shortcut-number">{number}</span><span className="shortcut-icon"><Icon /></span><span className="shortcut-title">{title}</span><span className="shortcut-subtitle">{subtitle}</span><span className="shortcut-arrow"><ArrowUpRightIcon /></span>
                </a>
              ))}
            </div>
          </section>

          <footer className="dashboard-footer"><span>FOOTBALL MANAGER CUP</span><span>DISEÑADO PARA QUIENES VIVEN EL JUEGO.</span><span>01 — 06</span></footer>
        </div>}
      </main>
      <nav className="bottom-nav" aria-label="Navegación móvil">
        <a href="#inicio" className={`bottom-nav-item ${activeView === "home" ? "bottom-nav-active" : ""}`} aria-current={activeView === "home" ? "page" : undefined} onClick={(event) => { event.preventDefault(); goHome(); }}><GridIcon /><span>Inicio</span></a>
        <a href="#mis-torneos" className={`bottom-nav-item ${["tournaments", "tournament", "create"].includes(activeView) ? "bottom-nav-active" : ""}`} aria-current={["tournaments", "tournament", "create"].includes(activeView) ? "page" : undefined} onClick={(event) => { event.preventDefault(); openTournaments(); }}><TrophyIcon /><span>Torneos</span></a>
        <a href="#equipos-y-jugadores" className={`bottom-nav-item ${activeView === "teams" ? "bottom-nav-active" : ""}`} aria-current={activeView === "teams" ? "page" : undefined} onClick={(event) => { event.preventDefault(); openSection("teams"); }}><UsersIcon /><span>Equipos</span></a>
        <a href="#estadísticas" className={`bottom-nav-item ${activeView === "stats" ? "bottom-nav-active" : ""}`} aria-current={activeView === "stats" ? "page" : undefined} onClick={(event) => { event.preventDefault(); openSection("stats"); }}><ChartIcon /><span>Stats</span></a>
      </nav>
    </div>
  );
}

function AuxiliaryPage({ section, onBack }: {
  section: { title: string; description: string; next: string };
  onBack: () => void;
}) {
  return (
    <section className="tournament-page auxiliary-page">
      <button className="demo-back" onClick={onBack}>← <span>Volver al inicio</span></button>
      <div className="tournament-page-heading">
        <span className="section-kicker">MÓDULO DEL TORNEO</span>
        <h1>{section.title.split(" ").slice(0, -1).join(" ")} <em>{section.title.split(" ").at(-1)}</em></h1>
        <p>{section.description}</p>
      </div>
      <div className="auxiliary-card">
        <span className="auxiliary-status"><span className="status-dot" /> SIGUIENTE ETAPA</span>
        <p>{section.next}</p>
      </div>
    </section>
  );
}
