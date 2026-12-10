import { NextResponse } from "next/server";
import { hasValidSession, isSameOriginRequest } from "@/lib/server/session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPrimaryWorkspaceId } from "@/lib/server/workspace";

export const runtime = "nodejs";

export async function GET() {
  if (!await hasValidSession()) {
    return NextResponse.json({ error: "Inicia sesión para consultar tus torneos." }, { status: 401 });
  }

  try {
    const ownerId = await getPrimaryWorkspaceId();
    const { data, error } = await getSupabaseAdmin()
      .from("tournaments")
      .select("id,name,sport,participant_mode,format_key,status,starts_at,created_at,format_config")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false });
    if (error || !data) throw new Error("Could not load tournaments.");

    const tournaments = data
      .filter((tournament) => tournament.format_config?.demo !== true)
      .map((tournament) => ({
        id: tournament.id,
        name: tournament.name,
        sport: tournament.sport,
        participant_mode: tournament.participant_mode,
        format_key: tournament.format_key,
        status: tournament.status,
        starts_at: tournament.starts_at,
        created_at: tournament.created_at,
      }));
    return NextResponse.json({ tournaments }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudieron cargar tus torneos." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Origen de solicitud no válido." }, { status: 403 });
  }
  if (!await hasValidSession()) {
    return NextResponse.json({ error: "Inicia sesión para crear un torneo." }, { status: 401 });
  }

  let body: { name?: unknown; sport?: unknown; participantMode?: unknown; formatKey?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const sport = typeof body.sport === "string" ? body.sport.trim() : "";
  const participantMode = body.participantMode;
  const formatKey = body.formatKey;
  if (name.length < 1 || name.length > 100) {
    return NextResponse.json({ error: "El nombre debe tener entre 1 y 100 caracteres." }, { status: 400 });
  }
  if (sport.length < 1 || sport.length > 60) {
    return NextResponse.json({ error: "Elige un deporte o escribe su nombre." }, { status: 400 });
  }
  if (participantMode !== "teams" && participantMode !== "individuals") {
    return NextResponse.json({ error: "El tipo de competencia no es válido." }, { status: 400 });
  }
  if (formatKey !== "league" && formatKey !== "single_elimination" && formatKey !== "groups") {
    return NextResponse.json({ error: "El formato elegido no es válido." }, { status: 400 });
  }

  try {
    const ownerId = await getPrimaryWorkspaceId();
    const { data, error } = await getSupabaseAdmin()
      .from("tournaments")
      .insert({
        owner_id: ownerId,
        name,
        sport,
        participant_mode: participantMode,
        format_key: formatKey,
        format_config: {},
        status: "draft",
      })
      .select("id,name,sport,participant_mode,format_key,status,starts_at,created_at")
      .single();

    if (error?.code === "23505") {
      return NextResponse.json({ error: "Ya existe un torneo con ese nombre." }, { status: 409 });
    }
    if (error || !data) throw new Error("Could not save tournament.");
    return NextResponse.json({ tournament: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar el torneo en Supabase." }, { status: 503 });
  }
}
