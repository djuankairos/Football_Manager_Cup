"use client";

import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { LockIcon, TrophyIcon } from "@/components/icons";

export function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState(["", "", "", ""]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const submitting = useRef(false);

  async function attemptUnlock(value = pin.join("")) {
    if (submitting.current) return;
    if (!/^\d{4}$/.test(value)) {
      setMessage("Ingresa los cuatro dígitos de tu PIN.");
      inputs.current[pin.findIndex((digit) => !digit) === -1 ? 0 : pin.findIndex((digit) => !digit)]?.focus();
      return;
    }
    submitting.current = true;
    setBusy(true);
    setMessage("Verificando acceso…");
    try {
      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: value }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setMessage(result.error ?? "No se pudo validar el acceso.");
        setPin(["", "", "", ""]);
        inputs.current[0]?.focus();
        return;
      }
      setMessage("Acceso listo");
      onUnlock();
    } catch {
      setMessage("No hay conexión. Intenta de nuevo.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  function updateDigit(index: number, event: ChangeEvent<HTMLInputElement>) {
    const digit = event.target.value.replace(/\D/g, "").slice(-1);
    const next = [...pin];
    next[index] = digit;
    setPin(next);
    setMessage("");
    if (digit && index < 3) inputs.current[index + 1]?.focus();
    if (digit && next.every(Boolean)) window.setTimeout(() => void attemptUnlock(next.join("")), 120);
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !pin[index] && index > 0) inputs.current[index - 1]?.focus();
    if (event.key === "ArrowLeft" && index > 0) inputs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < 3) inputs.current[index + 1]?.focus();
  }

  return (
    <main className="pin-page">
      <div className="pin-backdrop" aria-hidden="true"><div className="pitch-lines" /></div>
      <section className="pin-card" aria-labelledby="pin-heading">
        <a className="brand brand-centered" href="#inicio" aria-label="Football Manager Cup, inicio">
          <span className="brand-mark"><TrophyIcon /></span>
          <span className="brand-words"><strong>FOOTBALL</strong><span>MANAGER CUP</span></span>
        </a>
        <span className="eyebrow pin-eyebrow"><span className="status-dot" /> TU CENTRO DE TORNEOS</span>
        <h1 id="pin-heading">El juego empieza <em>aquí.</em></h1>
        <p className="pin-copy">Ingresa tu PIN de acceso para entrar a tu espacio de competición.</p>
        <form onSubmit={(event) => { event.preventDefault(); void attemptUnlock(); }}>
          <div className="pin-inputs" role="group" aria-label="PIN de cuatro dígitos">
            {pin.map((digit, index) => (
              <input
                key={index}
                ref={(element) => { inputs.current[index] = element; }}
                className="pin-digit"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                autoComplete={index === 0 ? "one-time-code" : "off"}
                aria-label={`Dígito ${index + 1} de 4`}
                value={digit}
                onChange={(event) => updateDigit(index, event)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                onPaste={(event) => {
                  event.preventDefault();
                  const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4).split("");
                  if (!digits.length) return;
                  const next = ["", "", "", ""];
                  digits.forEach((value, offset) => { next[offset] = value; });
                  setPin(next);
                  if (digits.length === 4) window.setTimeout(() => void attemptUnlock(digits.join("")), 120);
                  else inputs.current[digits.length]?.focus();
                }}
              />
            ))}
          </div>
          <p className="pin-message" aria-live="polite">{message || "PIN de 4 dígitos"}</p>
          <button className="pin-button" type="submit" disabled={busy}>
            <LockIcon /> {busy ? "Verificando…" : "Entrar a mi espacio"}
          </button>
        </form>
        <p className="pin-note">Tus torneos se guardan en la nube y estarán disponibles en tus dispositivos.</p>
      </section>
      <p className="pin-footer">DISEÑA TU TORNEO. ESCRIBE TU HISTORIA.</p>
    </main>
  );
}
