import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { vpsPayer } from "./history";

const idSchema = z.object({ id: z.string().uuid() });
const clientIdSchema = z.object({ clientId: z.string().uuid() });
const date = z.iso.date().nullable();
const amount = z.number().finite().nonnegative();
const clientSchema = z.object({
  name: z.string().trim().min(1).max(200), account: z.string().max(200),
  whatsapp: z.string().max(100), email: z.string().max(320), broker: z.string().max(200),
  joined: date, agreement: z.string().max(50), initial_deposit: amount, additional_deposit: amount,
  account_status: z.string().max(50), algo_fee_paid: z.string().max(50), last_payment: date,
  next_vps: date, vps_charge: amount, profit_period: z.string().max(50),
  profit_share_pct: amount, profit_settlement: date, referred_through: z.string().max(200),
  referral_pct: amount, cancellation: date,
});

export const getClients = createServerFn({ method: "GET" }).handler(async () => {
  const { dashboardStore } = await import("./gate.server");
  const { db, ownerId } = await dashboardStore();
  const { data, error } = await db.from("clients").select("*").eq("user_id", ownerId).order("created_at");
  if (error) throw new Error("Couldn't load clients.");
  return data;
});

export const saveClient = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().uuid().nullable(), client: clientSchema }))
  .handler(async ({ data }) => {
    const { dashboardStore } = await import("./gate.server");
    const { db, ownerId } = await dashboardStore();
    const query = data.id
      ? db.from("clients").update(data.client).eq("id", data.id).eq("user_id", ownerId)
      : db.from("clients").insert({ ...data.client, user_id: ownerId });
    const { data: saved, error } = await query.select("id").single();
    if (error) throw new Error("Couldn't save the client.");
    return saved;
  });

export const deleteClient = createServerFn({ method: "POST" }).inputValidator(idSchema)
  .handler(async ({ data }) => {
    const { dashboardStore } = await import("./gate.server");
    const { db, ownerId } = await dashboardStore();
    const { error } = await db.from("clients").delete().eq("id", data.id).eq("user_id", ownerId).select("id").single();
    if (error) throw new Error("Couldn't delete the client.");
    return { ok: true };
  });

export const getDeposits = createServerFn({ method: "GET" }).inputValidator(clientIdSchema)
  .handler(async ({ data }) => {
    const { dashboardStore } = await import("./gate.server");
    const { db, ownerId } = await dashboardStore();
    const { data: rows, error } = await db.from("deposits").select("*").eq("user_id", ownerId).eq("client_id", data.clientId).order("deposit_date").order("created_at");
    if (error) throw new Error("Couldn't load deposits.");
    return rows;
  });

export const getVpsHistory = createServerFn({ method: "GET" }).inputValidator(clientIdSchema)
  .handler(async ({ data }) => {
    const { dashboardStore } = await import("./gate.server");
    const { db, ownerId } = await dashboardStore();
    const { data: rows, error } = await db.from("vps_payments").select("*").eq("user_id", ownerId).eq("client_id", data.clientId).order("paid_on").order("created_at");
    if (error) throw new Error("Couldn't load VPS payment history.");
    return rows;
  });

export const addDeposit = createServerFn({ method: "POST" })
  .inputValidator(z.object({ client_id: z.string().uuid(), deposit_date: z.iso.date(), amount: amount.positive(), kind: z.enum(["Initial", "Additional"]) }))
  .handler(async ({ data }) => {
    const { dashboardStore } = await import("./gate.server");
    const { db, ownerId } = await dashboardStore();
    const { error: missing } = await db.from("clients").select("id").eq("id", data.client_id).eq("user_id", ownerId).single();
    if (missing) throw new Error("Client not found.");
    const { error } = await db.from("deposits").insert({ ...data, user_id: ownerId });
    if (error) throw new Error("Couldn't add the deposit.");
    return { ok: true };
  });

export const addVpsPayment = createServerFn({ method: "POST" })
  .inputValidator(z.object({ client_id: z.string().uuid(), paid_on: z.iso.date(), amount,
    who_paid: vpsPayer, coverage_start: z.iso.date(), coverage_end: z.iso.date(),
  }).refine((p) => p.coverage_end > p.coverage_start, "Coverage must end after it starts."))
  .handler(async ({ data }) => {
    const { dashboardStore } = await import("./gate.server");
    const { db, ownerId } = await dashboardStore();
    const { error: missing } = await db.from("clients").select("id").eq("id", data.client_id).eq("user_id", ownerId).single();
    if (missing) throw new Error("Client not found.");
    const { error } = await db.from("vps_payments").insert({ ...data, user_id: ownerId });
    if (error) throw new Error("Couldn't add the VPS payment.");
    return { ok: true };
  });

export const removeHistory = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().uuid(), table: z.enum(["deposits", "vps_payments"]) }))
  .handler(async ({ data }) => {
    const { dashboardStore } = await import("./gate.server");
    const { db, ownerId } = await dashboardStore();
    const { error } = await db.from(data.table).delete().eq("id", data.id).eq("user_id", ownerId).select("id").single();
    if (error) throw new Error("Couldn't remove this history entry.");
    return { ok: true };
  });