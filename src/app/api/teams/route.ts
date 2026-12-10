import { NextResponse } from "next/server";
import { hasValidSession, isSameOriginRequest } from "@/lib/server/session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPrimaryWorkspaceId } from "@/lib/server/workspace";

export const runtime = "nodejs";

export async function GET() {
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para ver tus equipos." }, { status: 401 });
  try {
    const ownerId = await getPrimaryWorkspaceId();
    const { data, error } = await getSupabaseAdmin().from("teams")
      .select("id,name,short_name,primary_color,secondary_color,players(id,full_name,jersey_number,position)")
      .eq("owner_id", ownerId).order("name");
    if (error || !data) throw new Error("Could not load teams.");
    return NextResponse.json({ teams: data }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudieron cargar los equipos." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origen de solicitud no válido." }, { status: 403 });
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para crear un equipo." }, { status: 401 });
  let body: { name?: unknown; shortName?: unknown };
  try { body = await request.json() as typeof body; }
  catch { return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 }); }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const shortName = typeof body.shortName === "string" && body.shortName.trim() ? body.shortName.trim().toUpperCase() : null;
  if (name.length < 1 || name.length > 80) return NextResponse.json({ error: "El nombre debe tener entre 1 y 80 caracteres." }, { status: 400 });
  if (shortName && shortName.length > 8) return NextResponse.json({ error: "El nombre corto admite hasta 8 caracteres." }, { status: 400 });
  try {
    const ownerId = await getPrimaryWorkspaceId();
    const { data, error } = await getSupabaseAdmin().from("teams")
      .insert({ owner_id: ownerId, name, short_name: shortName })
      .select("id,name,short_name,primary_color,secondary_color").single();
    if (error?.code === "23505") return NextResponse.json({ error: "Ya existe un equipo con ese nombre." }, { status: 409 });
    if (error || !data) throw new Error("Could not save team.");
    return NextResponse.json({ team: { ...data, players: [] } }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar el equipo." }, { status: 503 });
  }
}
