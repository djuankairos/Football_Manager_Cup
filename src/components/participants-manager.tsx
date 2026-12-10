"use client";

import { useEffect, useState, type FormEvent } from "react";
import { PlusIcon, UsersRoundIcon } from "@/components/icons";

type Participant = { id: string; name: string; participant_type: string; created_at: string };
const labels: Record<string, string> = { person: "Persona", marble: "Canica", car: "Carro", racer: "Corredor", custom: "Personalizado" };

export function ParticipantsManager({ onBack }: { onBack: () => void }) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [name, setName] = useState("");
  const [type, setType] = useState("person");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const response = await fetch("/api/participants", { cache: "no-store" });
      const result = await response.json() as { participants?: Participant[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudieron cargar los participantes.");
      setParticipants(result.participants ?? []); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudieron cargar los participantes."); }
    finally { setLoading(false); }
  }

  useEffect(() => { const timer = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(timer); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch("/api/participants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, participantType: type }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar el participante.");
      setName(""); await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar el participante."); }
    finally { setSaving(false); }
  }

  return <section className="tournament-page" aria-labelledby="participants-title">
    <button className="demo-back" onClick={onBack}>← <span>Volver al inicio</span></button>
    <div className="tournament-page-heading"><span className="section-kicker">COMPETICIONES INDIVIDUALES</span><h1 id="participants-title">Mis <em>participantes</em></h1><p>Registra personas, canicas, carros, corredores y otros competidores. Se guardan para usarlos en tus torneos.</p></div>
    {error && <p className="tournament-form-error team-error" role="alert">{error}</p>}
    <div className="participant-layout">
      <form className="tournament-form participant-create-form" onSubmit={submit}>
        <h2>Agregar participante</h2>
        <label className="tournament-field"><span>Nombre o identificador</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder="Ej. Martín, Canica azul" required /></label>
        <label className="tournament-field"><span>Tipo</span><select value={type} onChange={(event) => setType(event.target.value)}><option value="person">Persona</option><option value="marble">Canica</option><option value="car">Carro</option><option value="racer">Corredor</option><option value="custom">Otro</option></select></label>
        <button className="primary-button" type="submit" disabled={saving}><PlusIcon /> {saving ? "Guardando…" : "Agregar participante"}</button>
      </form>
      <div className="participant-list-panel"><div className="team-panel-heading"><h2>Lista guardada</h2><span>{participants.length}</span></div>
        {loading ? <p className="team-empty-copy">Cargando participantes…</p> : participants.length === 0 ? <div className="roster-empty"><UsersRoundIcon /><p>Tu lista está vacía. Agrega el primer participante.</p></div> : <div className="participant-list">{participants.map((participant) => <article className="participant-card" key={participant.id}><span className="participant-avatar"><UsersRoundIcon /></span><span className="player-copy"><strong>{participant.name}</strong><small>{labels[participant.participant_type] ?? "Personalizado"}</small></span></article>)}</div>}
      </div>
    </div>
  </section>;
}
