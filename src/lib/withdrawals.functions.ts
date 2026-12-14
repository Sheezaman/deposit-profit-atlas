import { createServerFn } from "@tanstack/react-start";
import { completeWithdrawalSchema } from "./withdrawals";

export const getExampleWithdrawals = createServerFn({ method: "GET" }).handler(async () => {
  const { exampleWithdrawalStore } = await import("./withdrawals.server");
  const { db, workspaceId } = await exampleWithdrawalStore();
  const { data, error } = await db.from("withdrawal_records").select("*").eq("workspace_id", workspaceId).order("withdrawal_number");
  if (error) throw new Error("Couldn't load example withdrawals. Please try again.");
  return data.map(({ workspace_id: _workspace, ...r }) => ({ ...r, workspace_id: "" }));
});

export const completeExampleWithdrawal = createServerFn({ method: "POST" })
  .inputValidator(completeWithdrawalSchema)
  .handler(async ({ data }) => {
    const today = new Date().toISOString().slice(0, 10);
    if (data.scheduled > today || data.actual > today) throw new Error("Only due withdrawals can be completed, using an actual date no later than today.");
    const { exampleWithdrawalStore } = await import("./withdrawals.server");
    const { db, workspaceId } = await exampleWithdrawalStore();
    const { error } = await db.rpc("complete_example_withdrawal", {
      p_workspace: workspaceId, p_client: data.clientId, p_joined: data.joined, p_number: data.number,
      p_scheduled: data.scheduled, p_actual: data.actual, p_gross: data.gross, p_net: data.net,
      p_received: data.received, p_reference: data.reference, p_notes: data.notes,
    });
    if (error) throw new Error("Couldn't complete this withdrawal. It may already be completed; refresh and try again.");
    return { ok: true };
  });
