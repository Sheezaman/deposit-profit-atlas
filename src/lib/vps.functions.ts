import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getVpsClients = createServerFn({ method: "GET" })
  .handler(async () => {
    const { dashboardStore } = await import("./gate.server");
    const { db, ownerId } = await dashboardStore();
    const { data, error } = await db.from("clients")
      .select("id,name,account,vps_charge,last_payment,next_vps").eq("user_id", ownerId).order("created_at");
    if (error) throw new Error("Couldn't load VPS details. Please try again.");
    return data;
  });

export const updateVpsPayment = createServerFn({ method: "POST" })
  .inputValidator(z.object({
    id: z.string().uuid(),
    monthlyFee: z.number().finite().nonnegative(),
    lastPaid: z.iso.date().nullable(),
    nextDue: z.iso.date().nullable(),
  }))
  .handler(async ({ data }) => {
    const { dashboardStore } = await import("./gate.server");
    const { db, ownerId } = await dashboardStore();
    const { error } = await db.from("clients").update({
      vps_charge: data.monthlyFee, last_payment: data.lastPaid, next_vps: data.nextDue,
    }).eq("id", data.id).eq("user_id", ownerId).select("id").single();
    if (error) throw new Error("Couldn't save VPS details. Please try again.");
    return { saved: true };
  });