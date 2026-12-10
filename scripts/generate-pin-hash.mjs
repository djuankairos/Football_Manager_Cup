import { randomBytes, scryptSync } from "node:crypto";
import { stdin, stdout } from "node:process";

if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
  console.error("Ejecuta este asistente en una terminal interactiva.");
  process.exit(1);
}

stdout.write("PIN nuevo de cuatro dígitos (no se mostrará): ");
stdin.setRawMode(true);
stdin.resume();

let pin = "";
function finish() {
  stdin.setRawMode(false);
  stdin.pause();
  stdout.write("\n");
  if (!/^\d{4}$/.test(pin)) {
    console.error("El PIN debe tener exactamente cuatro dígitos.");
    process.exit(1);
  }

  const salt = randomBytes(16);
  const digest = scryptSync(pin, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  pin = "";
  console.log(`FMC_PIN_HASH=scrypt$${salt.toString("base64url")}$${digest.toString("base64url")}`);
  console.log(`FMC_SESSION_SECRET=${randomBytes(32).toString("base64url")}`);
}

stdin.on("data", (chunk) => {
  const value = chunk.toString("utf8");
  if (value === "\u0003") {
    stdin.setRawMode(false);
    process.exit(130);
  }
  if (value === "\r" || value === "\n") {
    finish();
    return;
  }
  if (value === "\u007f" || value === "\b") {
    pin = pin.slice(0, -1);
    return;
  }
  if (/^\d$/.test(value) && pin.length < 4) pin += value;
});
