import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const getVpsClients = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("clients")
      .select("id,name,account,vps_charge,last_payment,next_vps").order("created_at");
    if (error) throw new Error("Couldn't load VPS details. Please try again.");
    return data;
  });

export const updateVpsPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    id: z.string().uuid(),
    monthlyFee: z.number().finite().nonnegative(),
    lastPaid: z.iso.date().nullable(),
    nextDue: z.iso.date().nullable(),
  }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("clients").update({
      vps_charge: data.monthlyFee, last_payment: data.lastPaid, next_vps: data.nextDue,
    }).eq("id", data.id).select("id").single();
    if (error) throw new Error("Couldn't save VPS details. Please try again.");
    return { saved: true };
  });