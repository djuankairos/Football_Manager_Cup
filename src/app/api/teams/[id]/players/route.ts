import { NextResponse } from "next/server";
import { hasValidSession, isSameOriginRequest } from "@/lib/server/session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPrimaryWorkspaceId } from "@/lib/server/workspace";

export const runtime = "nodejs";

export async function POST(request: Request, context: RouteContext<"/api/teams/[id]/players">) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origen de solicitud no válido." }, { status: 403 });
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para agregar jugadores." }, { status: 401 });
  const { id: teamId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(teamId)) return NextResponse.json({ error: "Equipo no válido." }, { status: 400 });
  let body: { fullName?: unknown; jerseyNumber?: unknown; position?: unknown };
  try { body = await request.json() as typeof body; }
  catch { return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 }); }
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const position = typeof body.position === "string" && body.position.trim() ? body.position.trim() : null;
  const jerseyNumber = body.jerseyNumber === "" || body.jerseyNumber === null || body.jerseyNumber === undefined ? null : Number(body.jerseyNumber);
  if (fullName.length < 1 || fullName.length > 100) return NextResponse.json({ error: "El nombre debe tener entre 1 y 100 caracteres." }, { status: 400 });
  if (jerseyNumber !== null && (!Number.isInteger(jerseyNumber) || jerseyNumber < 0 || jerseyNumber > 99)) return NextResponse.json({ error: "El dorsal debe estar entre 0 y 99." }, { status: 400 });
  if (position && position.length > 40) return NextResponse.json({ error: "La posición admite hasta 40 caracteres." }, { status: 400 });
  try {
    const ownerId = await getPrimaryWorkspaceId();
    const { data, error } = await getSupabaseAdmin().from("players")
      .insert({ owner_id: ownerId, team_id: teamId, full_name: fullName, jersey_number: jerseyNumber, position })
      .select("id,full_name,jersey_number,position").single();
    if (error?.code === "23505") return NextResponse.json({ error: "Ese dorsal ya está asignado en este equipo." }, { status: 409 });
    if (error?.code === "23514") return NextResponse.json({ error: "Cada equipo puede tener hasta 25 jugadores." }, { status: 409 });
    if (error?.code === "23503") return NextResponse.json({ error: "No encontramos ese equipo." }, { status: 404 });
    if (error || !data) throw new Error("Could not save player.");
    return NextResponse.json({ player: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar el jugador." }, { status: 503 });
  }
}
