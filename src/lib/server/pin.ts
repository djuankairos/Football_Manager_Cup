import "server-only";

import { createHmac, scrypt, timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";

const PIN_HASH_PREFIX = "scrypt";
const PIN_HASH_BYTES = 64;

export async function verifyAccessPin(pin: string): Promise<boolean> {
  const encoded = process.env.FMC_PIN_HASH;
  if (!encoded) throw new Error("FMC_PIN_HASH is not configured.");
  const [algorithm, saltText, digestText, extra] = encoded.split("$");
  if (algorithm !== PIN_HASH_PREFIX || !saltText || !digestText || extra !== undefined) {
    throw new Error("FMC_PIN_HASH has an invalid format.");
  }

  const salt = Buffer.from(saltText, "base64url");
  const expected = Buffer.from(digestText, "base64url");
  if (salt.length < 16 || expected.length !== PIN_HASH_BYTES) {
    throw new Error("FMC_PIN_HASH has an invalid length.");
  }

  const actual = await new Promise<Buffer>((resolve, reject) => {
    scrypt(pin, salt, PIN_HASH_BYTES, {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    }, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
  return timingSafeEqual(actual, expected);
}

export function hashRateLimitAddress(address: string): string {
  const secret = process.env.FMC_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("FMC_SESSION_SECRET must contain at least 32 bytes.");
  }
  return createHmac("sha256", secret).update(`fmc-pin-rate:${address}`).digest("hex");
}

export async function takePinAttempt(addressHash: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin().rpc("fmc_take_pin_attempt", {
    p_ip_hash: addressHash,
  });
  if (error) throw new Error("Could not check PIN rate limit.");
  return data === true;
}

export async function clearPinAttempts(addressHash: string): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("fmc_login_rate_limits")
    .delete()
    .eq("ip_hash", addressHash);
  if (error) throw new Error("Could not clear PIN rate limit.");
}
