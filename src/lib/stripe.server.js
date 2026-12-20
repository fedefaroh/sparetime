// Server-only Stripe helpers (sandbox keys only; nothing here ever uses a live key on its own).
import { secrets } from "base44:runtime";
import { getRequestHeader } from "@tanstack/react-start/server";

const encode = (obj) => {
  const params = new URLSearchParams();
  const walk = (key, value) => {
    if (value === undefined || value === null) return;
    if (typeof value === "object") for (const [k, v] of Object.entries(value)) walk(`${key}[${k}]`, v);
    else params.append(key, String(value));
  };
  for (const [k, v] of Object.entries(obj)) walk(k, v);
  return params;
};

export async function stripe(path, { method = "GET", body, idempotencyKey } = {}) {
  const key = secrets.get("STRIPE_SECRET_KEY");
  if (!key) throw new Error("Stripe is not configured.");
  const response = await fetch(`https://api.stripe.com/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      "Stripe-Version": "2025-10-29.clover",
      ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: body ? encode(body) : undefined,
  });
  const json = await response.json();
  if (!response.ok) {
    console.error("Stripe error", path, json?.error?.message);
    throw Object.assign(new Error(json?.error?.message ?? "Stripe request failed"), { status: response.status, stripe: json?.error });
  }
  return json;
}

/** The public app origin, from the platform header. Never from the request URL or Origin. */
export function appOrigin() {
  const origin = getRequestHeader("Base44-Api-Url");
  if (!origin) throw new Error("The app address is unavailable, so checkout was not started.");
  return origin.replace(/\/$/, "");
}

export const appIdMetadata = () => {
  const id = secrets.get("BASE44_APP_ID");
  return id ? { base44_app_id: id } : {};
};

const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** verifyCaller helper: checks Stripe's signature on the raw body and returns { event }, or null. */
export async function verifyStripeSignature({ request }) {
  const secret = secrets.get("STRIPE_WEBHOOK_SECRET");
  if (!secret) return null;
  const parts = Object.fromEntries(
    (request.headers.get("stripe-signature") ?? "").split(",").map((p) => p.split("=")).filter((p) => p.length === 2),
  );
  const timestamp = Number(parts.t);
  if (!timestamp || Math.abs(Date.now() / 1000 - timestamp) > 300) return null;
  const raw = await request.text();
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const expected = hex(await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(`${timestamp}.${raw}`)));
  const ok = (request.headers.get("stripe-signature") ?? "")
    .split(",")
    .filter((p) => p.startsWith("v1="))
    .some((p) => {
      const got = p.slice(3);
      let diff = got.length ^ expected.length;
      for (let i = 0; i < expected.length; i++) diff |= (got.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
      return diff === 0;
    });
  return ok ? { event: JSON.parse(raw) } : null;
}