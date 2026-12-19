import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import bcrypt from "bcryptjs";

const COOKIE = "iu_admin_session";
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
const ADMIN_WRITE_LIMIT = 60;
const hits = new Map<string, number[]>();

export async function rateLimit(key: string, limit = MAX_REQUESTS) {
  const now = Date.now();
  const current = (hits.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  if (current.length >= limit) return false;
  current.push(now); hits.set(key, current);
  if (hits.size > 3000) for (const [k, times] of hits) if (!times.some((at) => now - at < WINDOW_MS)) hits.delete(k);
  return true;
}
export async function requestKey() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}
export async function protectAdminMutation(request: Request) {
  const requestUrl = new URL(request.url);
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || requestUrl.protocol.slice(0, -1);
  const requestHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host");
  const allowedOrigins = new Set([requestUrl.origin]);
  if (requestHost && (protocol === "http" || protocol === "https")) {
    try { allowedOrigins.add(new URL(`${protocol}://${requestHost}`).origin); } catch { /* Ignore malformed proxy host headers. */ }
  }
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  let suppliedOrigin: string | null = origin;
  if (!suppliedOrigin && referer) {
    try { suppliedOrigin = new URL(referer).origin; } catch { suppliedOrigin = null; }
  }
  if (!suppliedOrigin || !allowedOrigins.has(suppliedOrigin)) {
    return new Response(JSON.stringify({ error: "This request could not be verified." }), { status: 403, headers: { "Content-Type": "application/json" } });
  }
  const key = await requestKey();
  if (!await rateLimit(`admin-write:${key}`, ADMIN_WRITE_LIMIT)) {
    return new Response(JSON.stringify({ error: "Too many admin changes. Try again shortly." }), { status: 429, headers: { "Content-Type": "application/json" } });
  }
  return null;
}
function secret() { return process.env.ADMIN_SESSION_SECRET ?? ""; }
function signature(payload: string) { return createHmac("sha256", secret()).update(payload).digest("base64url"); }
export async function verifyAdminPassword(password: string) {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const plain = process.env.ADMIN_PASSWORD;
  if (hash) return bcrypt.compare(password, hash);
  if (process.env.NODE_ENV === "production" || !plain || plain === "change-me") return false;
  const a = Buffer.from(password); const b = Buffer.from(plain);
  return a.length === b.length && timingSafeEqual(a, b);
}
export async function setAdminSession() {
  const payload = `${Date.now() + 1000 * 60 * 60 * 8}`;
  const value = `${payload}.${signature(payload)}`;
  (await cookies()).set(COOKIE, value, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 60 * 60 * 8 });
}
export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value || !secret()) return false;
  const [payload, sig] = value.split(".");
  if (!payload || !sig || Number(payload) < Date.now()) return false;
  const expected = Buffer.from(signature(payload)); const actual = Buffer.from(sig);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
export async function clearAdminSession() { (await cookies()).delete(COOKIE); }
export async function sendSubmissionNotice(subject: string, detail: Record<string, unknown>) {
  // Email is deliberately optional: local installs remain complete and usable without a provider key.
  if (!process.env.RESEND_API_KEY || !process.env.NOTIFICATION_EMAIL) {
    // Never copy submitted names, addresses, or messages into application logs.
    console.info("[InteractUp form] Email notifications are not configured; submission remains stored.");
    return;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "InteractUp <onboarding@resend.dev>", to: process.env.NOTIFICATION_EMAIL, subject, text: JSON.stringify(detail, null, 2) }),
    });
    if (!response.ok) console.error(`Email notification failed with status ${response.status}; submission remains stored.`);
  } catch (error) { console.error("Email notification failed; submission remains stored.", error); }
}
