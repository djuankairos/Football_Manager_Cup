import { NextResponse } from "next/server";
import { hasValidSession, isSameOriginRequest } from "@/lib/server/session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPrimaryWorkspaceId } from "@/lib/server/workspace";

export const runtime = "nodejs";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request, context: RouteContext<"/api/tournaments/[id]/matches/[matchId]/goals">) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origen de solicitud no válido." }, { status: 403 });
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para registrar un gol." }, { status: 401 });
  const { id, matchId } = await context.params;
  if (!uuidPattern.test(id) || !uuidPattern.test(matchId)) return NextResponse.json({ error: "Partido no válido." }, { status: 400 });
  let body: { entryId?: unknown; playerId?: unknown; minute?: unknown };
  try { body = await request.json() as typeof body; }
  catch { return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 }); }
  if (typeof body.entryId !== "string" || !uuidPattern.test(body.entryId) || typeof body.playerId !== "string" || !uuidPattern.test(body.playerId)) return NextResponse.json({ error: "Selecciona el equipo y el jugador que anotó." }, { status: 400 });
  const minute = body.minute === "" || body.minute === null || body.minute === undefined ? null : Number(body.minute);
  if (minute !== null && (!Number.isInteger(minute) || minute < 0 || minute > 150)) return NextResponse.json({ error: "El minuto debe estar entre 0 y 150." }, { status: 400 });

  try {
    const ownerId = await getPrimaryWorkspaceId();
    const admin = getSupabaseAdmin();
    const { data: match, error: matchError } = await admin.from("tournament_matches")
      .select("id,home_entry_id,away_entry_id,home_score,away_score")
      .eq("id", matchId).eq("tournament_id", id).eq("owner_id", ownerId).maybeSingle();
    if (matchError) throw new Error("Could not load match.");
    if (!match) return NextResponse.json({ error: "No encontramos ese partido." }, { status: 404 });
    if (body.entryId !== match.home_entry_id && body.entryId !== match.away_entry_id) return NextResponse.json({ error: "Ese equipo no participa en este partido." }, { status: 400 });

    const { data: entry, error: entryError } = await admin.from("tournament_entries").select("team_id").eq("id", body.entryId).eq("tournament_id", id).eq("owner_id", ownerId).maybeSingle();
    if (entryError) throw new Error("Could not load team entry.");
    if (!entry?.team_id) return NextResponse.json({ error: "Los goleadores solo están disponibles para torneos por equipos." }, { status: 409 });
    const { data: player, error: playerError } = await admin.from("players").select("id,full_name").eq("id", body.playerId).eq("team_id", entry.team_id).eq("owner_id", ownerId).maybeSingle();
    if (playerError) throw new Error("Could not load player.");
    if (!player) return NextResponse.json({ error: "El jugador no pertenece a ese equipo." }, { status: 400 });

    const { data: goal, error: goalError } = await admin.from("tournament_match_goals")
      .insert({ owner_id: ownerId, tournament_id: id, match_id: matchId, entry_id: body.entryId, player_id: player.id, player_name: player.full_name, minute })
      .select("id,match_id,entry_id,player_id,player_name,minute").single();
    if (goalError || !goal) {
      if (goalError?.code === "23514") return NextResponse.json({ error: "Revisa el marcador y el jugador seleccionado." }, { status: 409 });
      throw new Error("Could not record goal.");
    }
    const { data: updatedMatch, error: scoreError } = await admin.from("tournament_matches").select("id,home_score,away_score").eq("id", matchId).eq("owner_id", ownerId).single();
    if (scoreError || !updatedMatch) throw new Error("Goal recorded, but match score could not be loaded.");
    return NextResponse.json({ goal, score: { home: updatedMatch.home_score, away: updatedMatch.away_score } }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo registrar el gol." }, { status: 503 });
  }
}
