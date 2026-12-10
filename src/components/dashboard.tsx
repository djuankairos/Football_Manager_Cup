"use client";

import { useState } from "react";
import { ArrowUpRightIcon, ChartIcon, GridIcon, PlusIcon, TrophyIcon, UsersIcon, UsersRoundIcon } from "@/components/icons";
import { PinGate } from "@/components/pin-gate";
import { Sidebar } from "@/components/navigation";
import { DemoTournament } from "@/components/demo-tournament";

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
  const [activeView, setActiveView] = useState<"home" | "demo">("home");
  if (!unlocked) return <PinGate onUnlock={() => setUnlocked(true)} />;
  const openDemo = () => setActiveView("demo");
  const goHome = () => setActiveView("home");
  return (
    <div className="app-shell" id="inicio">
      <Sidebar onOpenDemo={openDemo} onHome={goHome} />
      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb"><span>ESPACIO PERSONAL</span><span className="breadcrumb-slash">/</span><strong>{activeView === "home" ? "INICIO" : "TORNEO DE PRUEBA"}</strong></div>
          <div className="profile-area"><span className="season-pill"><span className="status-dot" /> TEMPORADA 01</span><span className="profile-avatar">M</span></div>
        </header>
        {activeView === "demo" ? <DemoTournament onBack={goHome} /> : <div className="dashboard-content">
          <section className="hero-card">
            <div className="hero-art" aria-hidden="true"><div className="hero-orbit hero-orbit-one"/><div className="hero-orbit hero-orbit-two"/><div className="hero-star">✳</div><div className="hero-star hero-star-small">✦</div><div className="hero-ball"><span /></div><div className="hero-art-caption">EST. MMXXIV&nbsp; · &nbsp;LA COMPETICIÓN COMIENZA</div></div>
            <div className="hero-content">
              <div className="eyebrow"><span className="eyebrow-line" /> TU CASA DEL DEPORTE</div>
              <h1>Cada torneo<br/>tiene <em>una historia.</em></h1>
              <p>Diseña la competición. Reúne a tu gente.<br className="desktop-break"/> Haz que cada partido cuente.</p>
              <button type="button" className="primary-button" onClick={openDemo}><PlusIcon /> Probar un torneo <ArrowUpRightIcon /></button>
            </div>
            <div className="hero-index"><span>01</span> / 06</div>
          </section>

          <section className="welcome-strip" aria-label="Bienvenida"><div className="welcome-icon">✦</div><p>Bienvenido a tu centro de competición. <strong>Tu próxima temporada empieza aquí.</strong></p><span className="welcome-rule" /></section>

          <section className="section-block" aria-labelledby="space-heading">
            <div className="section-heading"><div><span className="section-kicker">TODO EN UN SOLO LUGAR</span><h2 id="space-heading">Tu espacio de juego</h2></div><span className="section-count">01 <i>/</i> 06</span></div>
            <div className="shortcut-grid">
              {shortcuts.map(({ title, subtitle, icon: Icon, href, number }) => (
                <a className="shortcut-card" href={href} key={title} onClick={(event) => {
                  if (title === "Crear torneo" || title === "Mis torneos") { event.preventDefault(); openDemo(); }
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
        <a href="#inicio" className="bottom-nav-item bottom-nav-active" onClick={(event) => { event.preventDefault(); goHome(); }}><GridIcon /><span>Inicio</span></a>
        <a href="#crear-torneo" className="bottom-nav-item" onClick={(event) => { event.preventDefault(); openDemo(); }}><TrophyIcon /><span>Torneos</span></a>
        <a href="#equipos-y-jugadores" className="bottom-nav-item"><UsersIcon /><span>Equipos</span></a>
        <a href="#estadísticas" className="bottom-nav-item"><ChartIcon /><span>Stats</span></a>
      </nav>
    </div>
  );
}
