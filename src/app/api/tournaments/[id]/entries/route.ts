import { NextResponse } from "next/server";
import { hasValidSession, isSameOriginRequest } from "@/lib/server/session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPrimaryWorkspaceId } from "@/lib/server/workspace";

export const runtime = "nodejs";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, context: RouteContext<"/api/tournaments/[id]/entries">) {
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para abrir el torneo." }, { status: 401 });
  const { id } = await context.params;
  if (!uuidPattern.test(id)) return NextResponse.json({ error: "Torneo no válido." }, { status: 400 });
  try {
    const ownerId = await getPrimaryWorkspaceId();
    const admin = getSupabaseAdmin();
    const { data: tournament, error: tournamentError } = await admin.from("tournaments")
      .select("id,name,sport,participant_mode,format_key,format_config,status")
      .eq("id", id).eq("owner_id", ownerId).maybeSingle();
    if (tournamentError) throw new Error("Could not load tournament.");
    if (!tournament) return NextResponse.json({ error: "No encontramos ese torneo." }, { status: 404 });
    const { count: matchCount, error: matchCountError } = await admin.from("tournament_matches")
      .select("id", { count: "exact", head: true }).eq("tournament_id", id).eq("owner_id", ownerId);
    if (matchCountError) throw new Error("Could not check whether the tournament has a schedule.");
    const hasSchedule = (matchCount ?? 0) > 0;

    if (tournament.participant_mode === "teams") {
      const [entriesResult, teamsResult] = await Promise.all([
        admin.from("tournament_entries").select("id,team_id,created_at").eq("tournament_id", id).eq("owner_id", ownerId).not("team_id", "is", null).order("created_at"),
        admin.from("teams").select("id,name,short_name,primary_color,secondary_color,players(id)").eq("owner_id", ownerId).order("name"),
      ]);
      if (entriesResult.error || teamsResult.error || !entriesResult.data || !teamsResult.data) throw new Error("Could not load teams.");
      const entries = entriesResult.data.map((entry) => ({ ...entry, team: teamsResult.data.find((team) => team.id === entry.team_id) ?? null }));
      const registered = new Set(entries.map((entry) => entry.team_id));
      const available = teamsResult.data.filter((team) => !registered.has(team.id));
      return NextResponse.json({ tournament, entries, available, hasSchedule }, { headers: { "Cache-Control": "no-store" } });
    }

    const [entriesResult, participantsResult] = await Promise.all([
      admin.from("tournament_entries").select("id,participant_id,created_at").eq("tournament_id", id).eq("owner_id", ownerId).not("participant_id", "is", null).order("created_at"),
      admin.from("participants").select("id,name,participant_type").eq("owner_id", ownerId).order("name"),
    ]);
    if (entriesResult.error || participantsResult.error || !entriesResult.data || !participantsResult.data) throw new Error("Could not load participants.");
    const entries = entriesResult.data.map((entry) => ({ ...entry, participant: participantsResult.data.find((item) => item.id === entry.participant_id) ?? null }));
    const registered = new Set(entries.map((entry) => entry.participant_id));
    const available = participantsResult.data.filter((item) => !registered.has(item.id));
    return NextResponse.json({ tournament, entries, available, hasSchedule }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo cargar la información del torneo." }, { status: 503 });
  }
}

export async function POST(request: Request, context: RouteContext<"/api/tournaments/[id]/entries">) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origen de solicitud no válido." }, { status: 403 });
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para agregar participantes." }, { status: 401 });
  const { id } = await context.params;
  if (!uuidPattern.test(id)) return NextResponse.json({ error: "Torneo no válido." }, { status: 400 });
  let body: { entityIds?: unknown };
  try { body = await request.json() as typeof body; }
  catch { return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 }); }
  if (!Array.isArray(body.entityIds) || body.entityIds.length < 1 || body.entityIds.length > 64 || body.entityIds.some((value) => typeof value !== "string" || !uuidPattern.test(value))) {
    return NextResponse.json({ error: "Selecciona entre 1 y 64 elementos válidos." }, { status: 400 });
  }

  try {
    const ownerId = await getPrimaryWorkspaceId();
    const admin = getSupabaseAdmin();
    const { data: tournament, error: tournamentError } = await admin.from("tournaments").select("id,owner_id,participant_mode").eq("id", id).eq("owner_id", ownerId).maybeSingle();
    if (tournamentError) throw new Error("Could not verify tournament.");
    if (!tournament) return NextResponse.json({ error: "No encontramos ese torneo." }, { status: 404 });
    const { count: matchCount, error: matchCountError } = await admin.from("tournament_matches")
      .select("id", { count: "exact", head: true }).eq("tournament_id", id).eq("owner_id", ownerId);
    if (matchCountError) throw new Error("Could not check whether the tournament has a schedule.");
    if ((matchCount ?? 0) > 0) {
      return NextResponse.json({ error: "La inscripción se cerró porque el torneo ya tiene calendario. Así evitamos dejar equipos sin partidos programados." }, { status: 409 });
    }

    const entityIds = [...new Set(body.entityIds as string[])];
    const isTeamTournament = tournament.participant_mode === "teams";
    const table = isTeamTournament ? "teams" : "participants";
    const entityColumn = isTeamTournament ? "team_id" : "participant_id";
    const { data: entities, error: entitiesError } = await admin.from(table).select("id").eq("owner_id", ownerId).in("id", entityIds);
    if (entitiesError) throw new Error("Could not validate participants.");
    if (!entities || entities.length !== entityIds.length) return NextResponse.json({ error: "Algunos elementos seleccionados ya no están disponibles." }, { status: 400 });
    const { data: existing, error: existingError } = await admin.from("tournament_entries").select(entityColumn).eq("tournament_id", id).eq("owner_id", ownerId);
    if (existingError || !existing) throw new Error("Could not load current entries.");
    const alreadyAdded = new Set(existing.map((entry: Record<string, string | null>) => entry[entityColumn]));
    const newIds = entityIds.filter((entityId) => !alreadyAdded.has(entityId));
    if (newIds.length === 0) return NextResponse.json({ added: 0 }, { headers: { "Cache-Control": "no-store" } });
    const rows = newIds.map((entityId) => ({ owner_id: ownerId, tournament_id: id, [entityColumn]: entityId }));
    const { error } = await admin.from("tournament_entries").insert(rows);
    if (error?.code === "23505") return NextResponse.json({ error: "Uno de esos elementos ya está inscrito en el torneo." }, { status: 409 });
    if (error) throw new Error("Could not register entries.");
    return NextResponse.json({ added: newIds.length }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudieron agregar al torneo." }, { status: 503 });
  }
}
