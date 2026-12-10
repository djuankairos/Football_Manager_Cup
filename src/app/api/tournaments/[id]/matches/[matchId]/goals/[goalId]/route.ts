import { NextResponse } from "next/server";
import { hasValidSession, isSameOriginRequest } from "@/lib/server/session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPrimaryWorkspaceId } from "@/lib/server/workspace";

export const runtime = "nodejs";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function DELETE(request: Request, context: RouteContext<"/api/tournaments/[id]/matches/[matchId]/goals/[goalId]">) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origen de solicitud no válido." }, { status: 403 });
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para corregir el goleador." }, { status: 401 });
  const { id, matchId, goalId } = await context.params;
  if (!uuidPattern.test(id) || !uuidPattern.test(matchId) || !uuidPattern.test(goalId)) return NextResponse.json({ error: "Gol no válido." }, { status: 400 });
  try {
    const ownerId = await getPrimaryWorkspaceId();
    const { data, error } = await getSupabaseAdmin().from("tournament_match_goals")
      .delete().eq("id", goalId).eq("match_id", matchId).eq("tournament_id", id).eq("owner_id", ownerId)
      .select("id").maybeSingle();
    if (error) throw new Error("Could not remove goal.");
    if (!data) return NextResponse.json({ error: "No encontramos ese gol." }, { status: 404 });
    const { data: match, error: matchError } = await getSupabaseAdmin().from("tournament_matches").select("home_score,away_score").eq("id", matchId).eq("tournament_id", id).eq("owner_id", ownerId).single();
    if (matchError || !match) throw new Error("Could not reload match score.");
    return NextResponse.json({ score: { home: match.home_score, away: match.away_score } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo quitar el gol." }, { status: 503 });
  }
}
