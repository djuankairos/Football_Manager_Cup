import { NextResponse } from "next/server";
import { hasValidSession, isSameOriginRequest } from "@/lib/server/session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getPrimaryWorkspaceId } from "@/lib/server/workspace";

export const runtime = "nodejs";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DAY_MS = 86_400_000;

export async function GET(_request: Request, context: RouteContext<"/api/tournaments/[id]/matches">) {
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para ver el calendario." }, { status: 401 });
  const { id } = await context.params;
  if (!uuidPattern.test(id)) return NextResponse.json({ error: "Torneo no válido." }, { status: 400 });
  try {
    const ownerId = await getPrimaryWorkspaceId();
    const admin = getSupabaseAdmin();
    const [tournamentResult, matchesResult] = await Promise.all([
      admin.from("tournaments").select("id,name,sport,participant_mode,format_key,status").eq("id", id).eq("owner_id", ownerId).maybeSingle(),
      admin.from("tournament_matches").select("id,round_number,date_label,home_team_name,away_team_name,home_score,away_score,home_entry_id,away_entry_id,scheduled_at,venue").eq("tournament_id", id).eq("owner_id", ownerId).order("round_number").order("scheduled_at", { ascending: true, nullsFirst: true }),
    ]);
    if (tournamentResult.error || matchesResult.error) throw new Error("Could not load fixtures.");
    if (!tournamentResult.data) return NextResponse.json({ error: "No encontramos ese torneo." }, { status: 404 });
    const matches = matchesResult.data ?? [];
    const matchIds = matches.map((match) => match.id as string);
    const entryIds = [...new Set(matches.flatMap((match) => [match.home_entry_id, match.away_entry_id]).filter((entryId): entryId is string => typeof entryId === "string"))];
    if (!matchIds.length) return NextResponse.json({ tournament: tournamentResult.data, matches, scorerOptions: [] }, { headers: { "Cache-Control": "no-store" } });

    const [goalsResult, entriesResult] = await Promise.all([
      admin.from("tournament_match_goals").select("id,match_id,entry_id,player_id,player_name,minute").eq("tournament_id", id).eq("owner_id", ownerId).in("match_id", matchIds).order("created_at"),
      entryIds.length ? admin.from("tournament_entries").select("id,team_id").eq("tournament_id", id).eq("owner_id", ownerId).in("id", entryIds) : Promise.resolve({ data: [], error: null }),
    ]);
    if (goalsResult.error || entriesResult.error || !goalsResult.data || !entriesResult.data) throw new Error("Could not load match events.");
    const teamIds = [...new Set(entriesResult.data.map((entry) => entry.team_id).filter((teamId): teamId is string => typeof teamId === "string"))];
    const playersResult = teamIds.length
      ? await admin.from("players").select("id,team_id,full_name,jersey_number,position").eq("owner_id", ownerId).in("team_id", teamIds).order("full_name")
      : { data: [], error: null };
    if (playersResult.error || !playersResult.data) throw new Error("Could not load player lists.");
    const teamByEntry = new Map(entriesResult.data.map((entry) => [entry.id as string, entry.team_id as string | null]));
    const enrichedMatches = matches.map((match) => ({ ...match, goals: goalsResult.data.filter((goal) => goal.match_id === match.id) }));
    const scorerOptions = entriesResult.data.map((entry) => ({
      entry_id: entry.id as string,
      players: playersResult.data.filter((player) => player.team_id === teamByEntry.get(entry.id as string)),
    }));
    return NextResponse.json({ tournament: tournamentResult.data, matches: enrichedMatches, scorerOptions }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo cargar el calendario." }, { status: 503 });
  }
}

export async function POST(request: Request, context: RouteContext<"/api/tournaments/[id]/matches">) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origen de solicitud no válido." }, { status: 403 });
  if (!await hasValidSession()) return NextResponse.json({ error: "Inicia sesión para programar partidos." }, { status: 401 });
  const { id } = await context.params;
  if (!uuidPattern.test(id)) return NextResponse.json({ error: "Torneo no válido." }, { status: 400 });

  let body: { startsAt?: unknown; daysBetweenRounds?: unknown; minutesBetweenMatches?: unknown; venue?: unknown };
  try { body = await request.json() as typeof body; }
  catch { return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 }); }
  const startsAt = typeof body.startsAt === "string" ? Date.parse(body.startsAt) : Number.NaN;
  const daysBetweenRounds = body.daysBetweenRounds;
  const minutesBetweenMatches = body.minutesBetweenMatches;
  const venue = typeof body.venue === "string" ? body.venue.trim() : "";
  if (!Number.isFinite(startsAt) || typeof body.startsAt !== "string" || !body.startsAt.includes("T")) return NextResponse.json({ error: "Elige una fecha y hora de inicio válidas." }, { status: 400 });
  if (!Number.isInteger(daysBetweenRounds) || (daysBetweenRounds as number) < 0 || (daysBetweenRounds as number) > 60) return NextResponse.json({ error: "Los días entre jornadas deben estar entre 0 y 60." }, { status: 400 });
  if (!Number.isInteger(minutesBetweenMatches) || (minutesBetweenMatches as number) < 30 || (minutesBetweenMatches as number) > 360) return NextResponse.json({ error: "El intervalo entre partidos debe estar entre 30 y 360 minutos." }, { status: 400 });
  if (venue.length > 100) return NextResponse.json({ error: "La cancha admite hasta 100 caracteres." }, { status: 400 });

  try {
    const ownerId = await getPrimaryWorkspaceId();
    const admin = getSupabaseAdmin();
    const { data: tournament, error: tournamentError } = await admin.from("tournaments").select("id,name,owner_id,participant_mode,format_key,status").eq("id", id).eq("owner_id", ownerId).maybeSingle();
    if (tournamentError) throw new Error("Could not verify tournament.");
    if (!tournament) return NextResponse.json({ error: "No encontramos ese torneo." }, { status: 404 });
    if (tournament.status === "completed" || tournament.status === "archived") return NextResponse.json({ error: "No puedes programar partidos en un torneo finalizado o archivado." }, { status: 409 });
    if (tournament.format_key !== "league") return NextResponse.json({ error: "El calendario automático de esta etapa está disponible para Liga todos contra todos." }, { status: 422 });

    const { count, error: matchCountError } = await admin.from("tournament_matches").select("id", { count: "exact", head: true }).eq("tournament_id", id).eq("owner_id", ownerId);
    if (matchCountError) throw new Error("Could not check existing matches.");
    if ((count ?? 0) > 0) return NextResponse.json({ error: "Este torneo ya tiene partidos. Edita el calendario existente para conservar resultados." }, { status: 409 });

    const { data: entries, error: entriesError } = await admin.from("tournament_entries")
      .select("id,team_id,participant_id,team:teams!tournament_entries_team_id_owner_id_fkey(name),participant:participants!tournament_entries_participant_id_owner_id_fkey(name)")
      .eq("tournament_id", id).eq("owner_id", ownerId).order("created_at");
    if (entriesError || !entries) throw new Error("Could not load tournament entries.");
    if (entries.length < 2) return NextResponse.json({ error: "Agrega al menos dos participantes antes de programar partidos." }, { status: 409 });
    if (entries.length > 64) return NextResponse.json({ error: "El calendario automático admite hasta 64 participantes por torneo." }, { status: 409 });

    const competitorsWithNames = entries.map((entry) => {
      const entity = (tournament.participant_mode === "teams" ? entry.team : entry.participant) as { name: string } | { name: string }[] | null;
      const name = Array.isArray(entity) ? entity[0]?.name : entity?.name;
      const entryId = entry.id as string;
      return typeof name === "string" ? { entryId, name } : null;
    }).filter((value): value is { entryId: string; name: string } => value !== null);
    if (competitorsWithNames.length !== entries.length) return NextResponse.json({ error: "Hay inscritos sin equipo o participante asociado." }, { status: 409 });
    const nameCounts = new Map<string, number>();
    for (const item of competitorsWithNames) nameCounts.set(item.name, (nameCounts.get(item.name) ?? 0) + 1);
    const nameIndexes = new Map<string, number>();
    const usedNames = new Set<string>();
    const competitors = competitorsWithNames.map((item) => {
      const index = (nameIndexes.get(item.name) ?? 0) + 1;
      nameIndexes.set(item.name, index);
      const suffix = (nameCounts.get(item.name) ?? 0) > 1 ? ` (${index})` : "";
      let displayName = `${item.name.slice(0, 120 - suffix.length)}${suffix}`;
      let collision = 2;
      while (usedNames.has(displayName)) {
        const collisionSuffix = ` [${collision++}]`;
        displayName = `${item.name.slice(0, 120 - collisionSuffix.length)}${collisionSuffix}`;
      }
      usedNames.add(displayName);
      return { ...item, name: displayName };
    });

    const rotating: ({ entryId: string; name: string } | null)[] = [...competitors];
    if (rotating.length % 2 === 1) rotating.push(null);
    const totalRounds = rotating.length - 1;
    const roundSize = rotating.length / 2;
    const matches = [];
    for (let round = 0; round < totalRounds; round++) {
      let matchSlot = 0;
      for (let slot = 0; slot < roundSize; slot++) {
        const first = rotating[slot];
        const second = rotating[rotating.length - 1 - slot];
        if (!first || !second) continue;
        const home = (round + slot) % 2 === 0 ? first : second;
        const away = (round + slot) % 2 === 0 ? second : first;
        const kickoff = new Date(startsAt + round * (daysBetweenRounds as number) * DAY_MS + matchSlot * (minutesBetweenMatches as number) * 60_000).toISOString();
        matchSlot += 1;
        matches.push({
          owner_id: ownerId,
          tournament_id: id,
          round_number: round + 1,
          date_label: `Jornada ${round + 1}`,
          home_team_name: home.name,
          away_team_name: away.name,
          home_entry_id: home.entryId,
          away_entry_id: away.entryId,
          scheduled_at: kickoff,
          venue: venue || null,
        });
      }
      const fixed = rotating[0];
      if (!fixed) throw new Error("Round-robin rotation became invalid.");
      const remainder = rotating.slice(1);
      remainder.unshift(remainder.pop()!);
      rotating.splice(0, rotating.length, fixed, ...remainder);
    }

    const { data: created, error: insertError } = await admin.from("tournament_matches").insert(matches).select("id");
    if (insertError || !created) throw new Error("Could not create matches.");
    if (tournament.status === "draft") await admin.from("tournaments").update({ status: "active" }).eq("id", id).eq("owner_id", ownerId);
    return NextResponse.json({ created: created.length }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo generar el calendario en Supabase." }, { status: 503 });
  }
}
