import { NextResponse } from "next/server";
import { buildGlobalStatistics } from "@/lib/statistics";
import { hasValidSession } from "@/lib/server/session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPrimaryWorkspaceId } from "@/lib/server/workspace";

export const runtime = "nodejs";

export async function GET() {
  if (!await hasValidSession()) {
    return NextResponse.json({ error: "Inicia sesión para consultar las estadísticas." }, { status: 401 });
  }

  try {
    const ownerId = await getPrimaryWorkspaceId();
    const supabase = getSupabaseAdmin();
    const [teamsResult, playersResult, participantsResult, tournamentsResult, entriesResult, matchesResult, goalsResult] = await Promise.all([
      supabase.from("teams").select("id,name").eq("owner_id", ownerId),
      supabase.from("players").select("id,full_name,team_id").eq("owner_id", ownerId),
      supabase.from("participants").select("id", { count: "exact", head: true }).eq("owner_id", ownerId),
      supabase.from("tournaments").select("id,status,format_config").eq("owner_id", ownerId),
      supabase.from("tournament_entries").select("id,tournament_id,team_id,participant_id").eq("owner_id", ownerId),
      supabase.from("tournament_matches").select("tournament_id,home_entry_id,away_entry_id,home_team_name,away_team_name,home_score,away_score").eq("owner_id", ownerId),
      supabase.from("tournament_match_goals").select("entry_id,player_id,player_name,tournament_id").eq("owner_id", ownerId),
    ]);

    const results = [teamsResult, playersResult, participantsResult, tournamentsResult, entriesResult, matchesResult, goalsResult];
    if (results.some((result) => result.error)) throw new Error("Could not load statistics.");
    const tournaments = (tournamentsResult.data ?? [])
      .filter((tournament) => (tournament.format_config as Record<string, unknown> | null)?.demo !== true)
      .map(({ id, status }) => ({ id, status }));

    const statistics = buildGlobalStatistics({
      teams: teamsResult.data ?? [],
      players: playersResult.data ?? [],
      participantsCount: participantsResult.count ?? 0,
      tournaments,
      entries: entriesResult.data ?? [],
      matches: matchesResult.data ?? [],
      goals: goalsResult.data ?? [],
    });
    return NextResponse.json(statistics, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudieron cargar las estadísticas. Intenta de nuevo." }, { status: 503 });
  }
}
