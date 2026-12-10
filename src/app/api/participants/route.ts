import { NextResponse } from "next/server";
import { hasValidSession, isSameOriginRequest } from "@/lib/server/session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPrimaryWorkspaceId } from "@/lib/server/workspace";

export const runtime = "nodejs";
const participantTypes = ["person", "marble", "car", "racer", "custom"] as const;

export async function GET() {
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para ver los participantes." }, { status: 401 });
  try {
    const ownerId = await getPrimaryWorkspaceId();
    const { data, error } = await getSupabaseAdmin().from("participants")
      .select("id,name,participant_type,attributes,created_at")
      .eq("owner_id", ownerId).order("name");
    if (error || !data) throw new Error("Could not load participants.");
    return NextResponse.json({ participants: data }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudieron cargar los participantes." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origen de solicitud no válido." }, { status: 403 });
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para crear un participante." }, { status: 401 });
  let body: { name?: unknown; participantType?: unknown };
  try { body = await request.json() as typeof body; }
  catch { return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 }); }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const participantType = body.participantType;
  if (name.length < 1 || name.length > 100) return NextResponse.json({ error: "El nombre debe tener entre 1 y 100 caracteres." }, { status: 400 });
  if (typeof participantType !== "string" || !participantTypes.includes(participantType as typeof participantTypes[number])) return NextResponse.json({ error: "El tipo de participante no es válido." }, { status: 400 });
  try {
    const ownerId = await getPrimaryWorkspaceId();
    const { data, error } = await getSupabaseAdmin().from("participants")
      .insert({ owner_id: ownerId, name, participant_type: participantType })
      .select("id,name,participant_type,attributes,created_at").single();
    if (error || !data) throw new Error("Could not save participant.");
    return NextResponse.json({ participant: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar el participante." }, { status: 503 });
  }
}
