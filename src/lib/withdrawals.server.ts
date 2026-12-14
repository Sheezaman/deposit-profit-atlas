import { setResponseHeader, useSession } from "@tanstack/react-start/server";

/** Server-generated, encrypted capability for example data only; never an auth user or private client owner. */
export async function exampleWithdrawalStore() {
  setResponseHeader("Cache-Control", "private, no-store");
  const secret = process.env["SESSION_SECRET"];
  if (!secret) throw new Error("Example withdrawal storage is not configured.");
  const session = await useSession<{ workspaceId?: string }>({
    name: "synthicatorx-example-withdrawals", password: secret, maxAge: 60 * 60 * 24 * 365,
    cookie: { httpOnly: true, secure: true, sameSite: "none", path: "/" },
  });
  let workspaceId = session.data.workspaceId;
  if (!workspaceId) {
    workspaceId = crypto.randomUUID();
    await session.update({ workspaceId });
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return { db: supabaseAdmin, workspaceId };
}
