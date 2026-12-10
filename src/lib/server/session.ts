import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "fmc_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function getSessionSecret(): string {
  const secret = process.env.FMC_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("FMC_SESSION_SECRET must contain at least 32 bytes.");
  }
  return secret;
}

function signature(value: string): string {
  return createHmac("sha256", getSessionSecret()).update(value).digest("base64url");
}

export function createSessionCookieValue(): string {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = `v1:${expiresAt}:${randomBytes(16).toString("base64url")}`;
  return `${payload}.${signature(payload)}`;
}

export function validateSessionCookieValue(value: string | undefined): boolean {
  if (!value) return false;
  const separator = value.lastIndexOf(".");
  if (separator < 1) return false;

  const payload = value.slice(0, separator);
  const providedSignature = value.slice(separator + 1);
  const expectedSignature = signature(payload);
  const provided = Buffer.from(providedSignature);
  const expected = Buffer.from(expectedSignature);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return false;

  const [version, expiry, nonce, ...rest] = payload.split(":");
  return version === "v1" && rest.length === 0 && Boolean(nonce) &&
    Number.isSafeInteger(Number(expiry)) && Number(expiry) > Math.floor(Date.now() / 1000);
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return process.env.NODE_ENV !== "production";
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export async function hasValidSession(): Promise<boolean> {
  const cookieStore = await cookies();
  try {
    return validateSessionCookieValue(cookieStore.get(COOKIE_NAME)?.value);
  } catch {
    return false;
  }
}

export const sessionCookie = {
  name: COOKIE_NAME,
  maxAge: SESSION_SECONDS,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
