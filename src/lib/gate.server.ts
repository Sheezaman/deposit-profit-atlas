import { createHash, timingSafeEqual } from "node:crypto";
import { useSession, setResponseHeader } from "@tanstack/react-start/server";

type GateSession = { passwordTag?: string };
const digest = (value: string) => createHash("sha256").update(value, "utf8").digest();

function settings() {
  const password = process.env["SITE_PASSWORD"];
  const secret = process.env["SESSION_SECRET"];
  if (!password || !secret) throw new Error("Dashboard password settings are not ready.");
  return { password, config: {
    name: "synthicatorx-gate", password: secret, maxAge: 60 * 60 * 24 * 7,
    cookie: { httpOnly: true, secure: true, sameSite: "none" as const, path: "/" },
  } };
}

export function passwordMatches(input: string, expected: string) {
  return timingSafeEqual(digest(input), digest(expected));
}

export async function gateIsUnlocked() {
  setResponseHeader("Cache-Control", "private, no-store");
  const { password, config } = settings();
  const session = await useSession<GateSession>(config);
  return !!session.data.passwordTag && passwordMatches(session.data.passwordTag, digest(password).toString("hex"));
}

export async function unlockPassword(input: string) {
  const { password, config } = settings();
  if (!passwordMatches(input, password)) return { ok: false as const };
  const session = await useSession<GateSession>(config);
  await session.update({ passwordTag: digest(password).toString("hex") });
  return { ok: true as const };
}

export async function clearGate() {
  const { config } = settings();
  const session = await useSession<GateSession>(config);
  await session.clear();
  return { ok: true as const };
}

/** Only the password-verified shared workspace may use privileged access. */
export async function dashboardStore() {
  if (!await gateIsUnlocked()) throw new Error("Unlock the dashboard to access saved records.");
  const ownerId = process.env["DASHBOARD_OWNER_ID"];
  if (!ownerId) throw new Error("Dashboard workspace is not configured.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return { db: supabaseAdmin, ownerId };
}