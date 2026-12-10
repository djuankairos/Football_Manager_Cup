import { NextResponse } from "next/server";
import { hasValidSession, isSameOriginRequest } from "@/lib/server/session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPrimaryWorkspaceId } from "@/lib/server/workspace";

export const runtime = "nodejs";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type MatchUpdate = { scheduledAt?: unknown; venue?: unknown; homeGoals?: unknown; awayGoals?: unknown };

export async function PATCH(request: Request, context: RouteContext<"/api/tournaments/[id]/matches/[matchId]">) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origen de solicitud no válido." }, { status: 403 });
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para editar el partido." }, { status: 401 });
  const { id, matchId } = await context.params;
  if (!uuidPattern.test(id) || !uuidPattern.test(matchId)) return NextResponse.json({ error: "Partido no válido." }, { status: 400 });
  let body: MatchUpdate;
  try { body = await request.json() as MatchUpdate; }
  catch { return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 }); }

  const update: Record<string, string | number | null> = {};
  if (Object.hasOwn(body, "scheduledAt")) {
    if (body.scheduledAt !== null && (typeof body.scheduledAt !== "string" || !Number.isFinite(Date.parse(body.scheduledAt)))) return NextResponse.json({ error: "La fecha u hora no es válida." }, { status: 400 });
    update.scheduled_at = body.scheduledAt as string | null;
  }
  if (Object.hasOwn(body, "venue")) {
    if (body.venue !== null && typeof body.venue !== "string") return NextResponse.json({ error: "La cancha no es válida." }, { status: 400 });
    const venue = typeof body.venue === "string" ? body.venue.trim() : "";
    if (venue.length > 100) return NextResponse.json({ error: "La cancha admite hasta 100 caracteres." }, { status: 400 });
    update.venue = venue || null;
  }
  const includesScore = Object.hasOwn(body, "homeGoals") || Object.hasOwn(body, "awayGoals");
  if (includesScore) {
    if (!Object.hasOwn(body, "homeGoals") || !Object.hasOwn(body, "awayGoals")) return NextResponse.json({ error: "Ingresa ambos marcadores." }, { status: 400 });
    const home = body.homeGoals;
    const away = body.awayGoals;
    const bothEmpty = home === null && away === null;
    const valid = bothEmpty || (Number.isInteger(home) && Number.isInteger(away) && (home as number) >= 0 && (home as number) <= 99 && (away as number) >= 0 && (away as number) <= 99);
    if (!valid) return NextResponse.json({ error: "Los marcadores deben ser dos números entre 0 y 99." }, { status: 400 });
    update.home_score = bothEmpty ? null : home as number;
    update.away_score = bothEmpty ? null : away as number;
  }
  if (Object.keys(update).length === 0) return NextResponse.json({ error: "No hay cambios para guardar." }, { status: 400 });

  try {
    const ownerId = await getPrimaryWorkspaceId();
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from("tournament_matches")
      .update(update)
      .eq("id", matchId).eq("tournament_id", id).eq("owner_id", ownerId)
      .select("id,round_number,date_label,home_team_name,away_team_name,home_score,away_score,home_entry_id,away_entry_id,scheduled_at,venue")
      .maybeSingle();
    if (error) throw new Error("Could not update match.");
    if (!data) return NextResponse.json({ error: "No encontramos ese partido." }, { status: 404 });
    return NextResponse.json({ match: data }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar el partido." }, { status: 503 });
  }
}
