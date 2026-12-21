/**
 * Cloudflare Worker for the portfolio.
 * Serves static assets from ./public and handles the contact form at /api/contact.
 *
 * The same handler also runs on Cloudflare Pages via functions/api/contact.js.
 *
 * Contact form secret (Cloudflare secret, never committed):
 *   RESEND_API_KEY  – Resend API key
 * Optional variables:
 *   FROM_EMAIL      – sender. Defaults to Resend's shared test sender, which can
 *                     only deliver to the Resend account owner's own address
 *                     (fine when that account is saif.nizam2013@gmail.com).
 *   CONTACT_EMAIL   – destination (defaults to saif.nizam2013@gmail.com)
 */
const DEFAULT_TO = "saif.nizam2013@gmail.com";
const DEFAULT_FROM = "Saif Portfolio <onboarding@resend.dev>";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const hits = new Map();

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export function clean(value, max) {
  if (typeof value !== "string") return "";
  // strip control characters except newlines/tabs, trim, cap length
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
}

export function isConfigured(env) {
  return Boolean(env && env.RESEND_API_KEY);
}

function rateLimited(ip, now = Date.now()) {
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > RATE_MAX;
}

export function validate(body) {
  const name = clean(body.name, 80);
  const email = clean(body.email, 120);
  const message = clean(body.message, 3000);
  if (!name || !EMAIL_RE.test(email) || message.length < 5 || /[\r\n]/.test(name) || /[\r\n]/.test(email)) {
    return { error: "Please provide a valid name, email, and message." };
  }
  return { name, email, message };
}

export async function handleContact(request, env, fetchImpl = fetch) {
  if (request.method === "GET") return json({ enabled: isConfigured(env) });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (origin) {
    let ok = false;
    try { ok = new URL(origin).host === url.host; } catch { ok = false; }
    if (!ok) return json({ error: "Invalid origin." }, 403);
  }
  if (!(request.headers.get("Content-Type") || "").includes("application/json")) {
    return json({ error: "Invalid request." }, 415);
  }
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > 16000) return json({ error: "Request too large." }, 413);

  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  if (!body || typeof body !== "object") return json({ error: "Invalid request." }, 400);

  // Spam traps: honeypot field and submissions faster than a human could type.
  if (body.website) return json({ ok: true });
  if (typeof body.elapsed === "number" && body.elapsed < 2500) return json({ error: "Please try again." }, 400);

  const v = validate(body);
  if (v.error) return json({ error: v.error }, 400);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (rateLimited(ip)) return json({ error: "Too many messages. Please try again later." }, 429);

  if (!isConfigured(env)) return json({ error: "Contact service is not configured." }, 503);

  let res;
  try {
    res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.FROM_EMAIL || DEFAULT_FROM,
        to: [env.CONTACT_EMAIL || DEFAULT_TO],
        reply_to: v.email,
        subject: `Portfolio message from ${v.name}`,
        text: `Name: ${v.name}\nEmail: ${v.email}\n\n${v.message}`
      })
    });
  } catch {
    return json({ error: "Email service unavailable." }, 502);
  }
  if (!res.ok) return json({ error: "Email provider rejected the message." }, 502);
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/contact") return handleContact(request, env);
    return env.ASSETS.fetch(request);
  }
};
