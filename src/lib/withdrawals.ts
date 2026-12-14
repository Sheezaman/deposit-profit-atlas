import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";

export type WithdrawalRecord = Tables<"withdrawal_records">;
export type WithdrawalClient = Pick<Tables<"clients">, "id" | "name" | "account" | "joined">;
export type WithdrawalStatus = "Upcoming" | "Due" | "Overdue" | "Completed";
export const withdrawalFilters = ["All", "Upcoming", "Due", "Overdue", "Completed"] as const;
const moneyAmount = z.number().finite().nonnegative().max(999999999999.99).refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 0.0001, "Use at most two decimal places.");
export const completeWithdrawalSchema = z.object({
  clientId: z.string().uuid(), joined: z.iso.date(), number: z.number().int().min(1).max(1200),
  scheduled: z.iso.date(), actual: z.iso.date(), gross: moneyAmount, net: moneyAmount, received: moneyAmount,
  reference: z.string().trim().max(200), notes: z.string().trim().max(5000), confirmed: z.literal(true),
}).refine((p) => p.actual >= p.scheduled, "Actual withdrawal date cannot be before its scheduled date.");
export type CompleteWithdrawal = z.infer<typeof completeWithdrawalSchema>;

/** Always anchor to the joining day: Jan 31 → Feb 28 → Mar 31 (no month-end drift). */
export function withdrawalAnniversary(joined: string, number: number): string {
  z.iso.date().parse(joined);
  if (!Number.isInteger(number) || number < 1 || number > 1201) throw new Error("Invalid withdrawal number.");
  const [year, month, day] = joined.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) throw new Error("Invalid joining date.");
  const first = new Date(Date.UTC(year, month - 1 + number, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return `${first.getUTCFullYear()}-${String(first.getUTCMonth() + 1).padStart(2, "0")}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
}

export function profitSplit(net: number) {
  moneyAmount.parse(net);
  const cents = Math.round(net * 100);
  const clientCents = Math.round(cents / 2);
  return { client: clientCents / 100, company: (cents - clientCents) / 100 };
}

export function withdrawalStatus(record: Pick<WithdrawalRecord, "payment_status" | "scheduled_date">, today: string): WithdrawalStatus {
  if (record.payment_status === "Completed") return "Completed";
  return record.scheduled_date === today ? "Due" : record.scheduled_date < today ? "Overdue" : "Upcoming";
}

export function withdrawalNumber(number: number): string {
  const words = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth"];
  if (words[number - 1]) return words[number - 1]!;
  const mod = number % 100;
  const suffix = mod >= 11 && mod <= 13 ? "th" : number % 10 === 1 ? "st" : number % 10 === 2 ? "nd" : number % 10 === 3 ? "rd" : "th";
  return `${number}${suffix}`;
}

export function pendingWithdrawal(client: WithdrawalClient, records: WithdrawalRecord[]): WithdrawalRecord | null {
  const existing = records.filter((r) => r.client_id === client.id).sort((a, b) => b.withdrawal_number - a.withdrawal_number);
  const pending = existing.find((r) => r.payment_status !== "Completed");
  if (pending) return pending;
  // Cloud creates the next record atomically. Never invent another when stored history exists.
  if (existing.length || !client.joined || !z.iso.date().safeParse(client.joined).success) return null;
  return {
    id: `first-${client.id}`, workspace_id: "", client_id: client.id, joined_date: client.joined,
    withdrawal_number: 1, scheduled_date: withdrawalAnniversary(client.joined, 1), payment_status: "Pending",
    actual_completion_date: null, gross_profit: null, net_profit: null, client_share: null, company_share: null,
    amount_received: null, transaction_reference: "", notes: "", created_at: "",
  };
}

export function withdrawalStatistics(clients: WithdrawalClient[], records: WithdrawalRecord[], today: string) {
  const ids = new Set(clients.map((c) => c.id));
  const saved = records.filter((r) => ids.has(r.client_id));
  const pending = clients.map((c) => pendingWithdrawal(c, saved)).filter((r): r is WithdrawalRecord => !!r);
  const completed = saved.filter((r) => r.payment_status === "Completed");
  return {
    totalClients: clients.length,
    dueThisMonth: [...pending, ...completed].filter((r) => r.scheduled_date.slice(0, 7) === today.slice(0, 7)).length,
    upcoming: pending.filter((r) => withdrawalStatus(r, today) === "Upcoming").length,
    overdue: pending.filter((r) => withdrawalStatus(r, today) === "Overdue").length,
    completed: completed.length,
    received: completed.reduce((sum, r) => sum + Number(r.amount_received ?? 0), 0),
    netWithdrawn: completed.reduce((sum, r) => sum + Math.round(Number(r.net_profit ?? 0) * 100), 0) / 100,
    clientPaid: completed.reduce((sum, r) => sum + Math.round(Number(r.client_share ?? 0) * 100), 0) / 100,
  };
}
