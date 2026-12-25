import type { Env } from "./types";

const COOKIE_NAME = "xmas_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function signValue(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return toHex(sig);
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

export function isAdminConfigured(env: Env): boolean {
  return typeof env.ADMIN_PASSWORD === "string" && env.ADMIN_PASSWORD.length > 0;
}

export async function verifyPassword(env: Env, password: string): Promise<boolean> {
  if (!isAdminConfigured(env)) return false;
  // Constant-length HMAC comparison avoids length leaks
  const secret = env.ADMIN_PASSWORD!;
  const [a, b] = await Promise.all([signValue(secret, password), signValue(secret, secret)]);
  return timingSafeEqual(a, b);
}

export async function createSessionCookie(env: Env, requestUrl: URL): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `admin.${exp}`;
  const sig = await signValue(env.ADMIN_PASSWORD!, payload);
  const value = encodeURIComponent(`${payload}.${sig}`);
  const secure = requestUrl.protocol === "https:" ? "; Secure" : "";
  return `${COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

export function clearSessionCookie(requestUrl: URL): string {
  const secure = requestUrl.protocol === "https:" ? "; Secure" : "";
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export async function isAuthenticated(request: Request, env: Env): Promise<boolean> {
  if (!isAdminConfigured(env)) return false;

  const authHeader = request.headers.get("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (await verifyPassword(env, token)) return true;
  }

  const cookies = parseCookies(request.headers.get("Cookie"));
  const raw = cookies[COOKIE_NAME];
  if (!raw) return false;

  const parts = raw.split(".");
  if (parts.length !== 3 || parts[0] !== "admin") return false;

  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;

  const expectedSig = await signValue(env.ADMIN_PASSWORD!, `admin.${parts[1]}`);
  return timingSafeEqual(parts[2], expectedSig);
}
