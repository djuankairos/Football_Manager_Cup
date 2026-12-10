import { NextResponse } from "next/server";
import { ensureDemoTournament, getDemoMatches } from "@/lib/server/demo-tournament";
import { hasValidSession, isSameOriginRequest } from "@/lib/server/session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";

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

  try {
    const supabase = getSupabaseAdmin();
    const { ownerId, tournamentId } = await ensureDemoTournament();
    const { data, error } = await supabase.from("tournament_matches")
      .update({ home_score: homeGoals as number, away_score: awayGoals as number })
      .eq("id", id)
      .eq("owner_id", ownerId)
      .eq("tournament_id", tournamentId)
      .select("id,round_number,date_label,home_team_name,away_team_name,home_score,away_score")
      .single();
    if (error || !data) {
      return NextResponse.json({ error: "No se pudo guardar el resultado." }, { status: 500 });
    }
    return NextResponse.json({
      match: {
        id: data.id,
        round: data.round_number,
        date: data.date_label,
        home: data.home_team_name,
        away: data.away_team_name,
        homeGoals: data.home_score,
        awayGoals: data.away_score,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar el resultado en Supabase." }, { status: 503 });
  }
}
