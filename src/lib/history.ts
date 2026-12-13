import { z } from "zod";

export const vpsPayer = z.enum(["Client", "Admin"]);
export type VpsPayer = z.infer<typeof vpsPayer>;

export type DepositKind = "Initial" | "Additional";
export type DepositEntry = { amount: number; kind: DepositKind };
export type VpsEntry = { paid_on: string; coverage_end: string };

/** Same day next month, clamped to the month's last day (31 Jan -> 28/29 Feb). */
export function addMonth(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  if (y === undefined || m === undefined || d === undefined) throw new Error("Invalid date");
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

/** A new payment covers one month, starting where the previous coverage ended (or the current due date, or the payment date). */
export function nextCoverage(payments: VpsEntry[], currentDue: string | null, paidOn: string) {
  const lastEnd = payments.reduce<string | null>((m, p) => (!m || p.coverage_end > m ? p.coverage_end : m), null);
  const start = lastEnd ?? (currentDue || paidOn);
  return { start, end: addMonth(start) };
}

/** Client dates derived from the payment history. */
export function vpsSummary(payments: VpsEntry[]) {
  const first = payments[0];
  if (!first) return { lastPaid: null, nextDue: null };
  const lastPaid = payments.reduce((m, p) => (p.paid_on > m ? p.paid_on : m), first.paid_on);
  const nextDue = payments.reduce((m, p) => (p.coverage_end > m ? p.coverage_end : m), first.coverage_end);
  return { lastPaid, nextDue };
}

export function depositTotals(entries: DepositEntry[]) {
  const initial = entries.filter((e) => e.kind === "Initial").reduce((s, e) => s + e.amount, 0);
  const additional = entries.filter((e) => e.kind === "Additional").reduce((s, e) => s + e.amount, 0);
  return { initial, additional, total: initial + additional };
}
