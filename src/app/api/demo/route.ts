import { NextResponse } from "next/server";
import { getDemoMatchWithScore, getDemoMatches } from "@/lib/server/demo-tournament";
import { hasValidSession, isSameOriginRequest } from "@/lib/server/session";

export const runtime = "nodejs";

export async function GET() {
  if (!await hasValidSession()) {
    return NextResponse.json({ error: "Inicia sesión para consultar este torneo." }, { status: 401 });
  }
  try {
    const matches = await getDemoMatches();
    return NextResponse.json({ matches }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo cargar el torneo guardado." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Origen de solicitud no válido." }, { status: 403 });
  }
  if (!await hasValidSession()) {
    return NextResponse.json({ error: "Inicia sesión para editar este torneo." }, { status: 401 });
  }

  let body: { id?: unknown; homeGoals?: unknown; awayGoals?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 });
  }
  const { id, homeGoals, awayGoals } = body;
  if (typeof id !== "string" ||
      !Number.isInteger(homeGoals) || !Number.isInteger(awayGoals) ||
      (homeGoals as number) < 0 || (homeGoals as number) > 99 ||
      (awayGoals as number) < 0 || (awayGoals as number) > 99) {
    return NextResponse.json({ error: "Marcador no válido." }, { status: 400 });
  }

  const match = getDemoMatchWithScore(id, homeGoals as number, awayGoals as number);
  if (!match) return NextResponse.json({ error: "Ese partido de muestra no existe." }, { status: 404 });
  return NextResponse.json({ match }, { headers: { "Cache-Control": "no-store" } });
}
