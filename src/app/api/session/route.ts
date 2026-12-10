import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { clearPinAttempts, hashRateLimitAddress, takePinAttempt, verifyAccessPin } from "@/lib/server/pin";
import { createSessionCookieValue, hasValidSession, isSameOriginRequest, sessionCookie } from "@/lib/server/session";

export const runtime = "nodejs";

function addressFromHeaders(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    "local-development";
}

export async function GET() {
  return NextResponse.json({ authenticated: await hasValidSession() }, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Origen de solicitud no válido." }, { status: 403 });
  }
  let pin: unknown;
  try {
    const body = await request.json() as { pin?: unknown };
    pin = body.pin;
  } catch {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 });
  }
  if (typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
    return NextResponse.json({ error: "Ingresa un PIN de 4 dígitos." }, { status: 400 });
  }

  try {
    const addressHash = hashRateLimitAddress(addressFromHeaders(request.headers));
    if (!await takePinAttempt(addressHash)) {
      return NextResponse.json({ error: "Demasiados intentos. Espera 15 minutos." }, { status: 429 });
    }
    if (!await verifyAccessPin(pin)) {
      return NextResponse.json({ error: "El PIN no es correcto." }, { status: 401 });
    }
    await clearPinAttempts(addressHash);
    const cookieStore = await cookies();
    cookieStore.set(sessionCookie.name, createSessionCookieValue(), sessionCookie);
    return NextResponse.json({ authenticated: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({
      error: "El acceso aún no está configurado en este entorno.",
    }, { status: 503 });
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(sessionCookie.name);
  return NextResponse.json({ authenticated: false }, { headers: { "Cache-Control": "no-store" } });
}
