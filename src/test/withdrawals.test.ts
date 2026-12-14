import { describe, expect, it } from "vitest";
import { completeWithdrawalSchema, pendingWithdrawal, profitSplit, withdrawalAnniversary, withdrawalStatistics, withdrawalStatus, type WithdrawalClient, type WithdrawalRecord } from "@/lib/withdrawals";

const client: WithdrawalClient = { id: "00000000-0000-4000-8000-000000000001", name: "Example One", account: "DEMO-1", joined: "2026-12-01" };
const base = (): WithdrawalRecord => ({
  id: "00000000-0000-4000-8000-000000000010", workspace_id: "", client_id: client.id,
  joined_date: "2026-12-01", withdrawal_number: 1, scheduled_date: "2027-01-01", actual_completion_date: null,
  payment_status: "Pending", gross_profit: null, net_profit: null, client_share: null, company_share: null, amount_received: null,
  transaction_reference: "", notes: "", created_at: "",
});

describe("Individual monthly withdrawal rules", () => {
  it("uses the 1 December joining date for a 1 January first withdrawal", () => expect(withdrawalAnniversary("2026-12-01", 1)).toBe("2027-01-01"));
  it("uses the 15 December joining date for a 15 January first withdrawal", () => expect(withdrawalAnniversary("2026-12-15", 1)).toBe("2027-01-15"));
  it("keeps second and third withdrawals on the joining anniversary", () => {
    expect(withdrawalAnniversary("2026-12-01", 2)).toBe("2027-02-01");
    expect(withdrawalAnniversary("2026-12-01", 3)).toBe("2027-03-01");
  });
  it("clamps short months without drifting later anniversaries", () => {
    expect(withdrawalAnniversary("2027-01-31", 1)).toBe("2027-02-28");
    expect(withdrawalAnniversary("2027-01-31", 2)).toBe("2027-03-31");
    expect(withdrawalAnniversary("2028-01-31", 1)).toBe("2028-02-29");
  });
  it("does not generate later records just because the first is overdue", () => {
    expect(pendingWithdrawal(client, [])?.withdrawal_number).toBe(1);
    expect(pendingWithdrawal(client, [])?.scheduled_date).toBe("2027-01-01");
  });
  it("does not guess a joining date for clients missing one", () => expect(pendingWithdrawal({ ...client, joined: null }, [])).toBeNull());
  it("retains the stored schedule anchor when a client joining date is changed", () => {
    const next = { ...base(), withdrawal_number: 2, scheduled_date: "2027-02-01" };
    expect(pendingWithdrawal({ ...client, joined: "2026-12-15" }, [next])?.joined_date).toBe("2026-12-01");
  });
  it("does not fabricate a next record if completion data is missing the atomic successor", () => expect(pendingWithdrawal(client, [{ ...base(), payment_status: "Completed" }])).toBeNull());
  it("marks future withdrawals Upcoming", () => expect(withdrawalStatus(base(), "2026-12-31")).toBe("Upcoming"));
  it("marks today's withdrawal Due", () => expect(withdrawalStatus(base(), "2027-01-01")).toBe("Due"));
  it("marks uncompleted past withdrawals Overdue", () => expect(withdrawalStatus(base(), "2027-01-02")).toBe("Overdue"));
  it("keeps successful past withdrawals Completed", () => expect(withdrawalStatus({ ...base(), payment_status: "Completed" }, "2027-03-01")).toBe("Completed"));
  it("calculates both 50 percent shares from actual net profit", () => expect(profitSplit(800)).toEqual({ client: 400, company: 400 }));
  it("does not assume a profit for zero recorded net profit", () => expect(profitSplit(0)).toEqual({ client: 0, company: 0 }));
  it("keeps the total exact when a cent cannot be evenly divided", () => expect(profitSplit(100.01)).toEqual({ client: 50.01, company: 50 }));
  it("requires confirmed actual amounts", () => {
    const input = { clientId: client.id, joined: client.joined, number: 1, scheduled: "2027-01-01", actual: "2027-01-02", gross: 1000, net: 800, received: 400, reference: "TX-1", notes: "", confirmed: false };
    expect(completeWithdrawalSchema.safeParse(input).success).toBe(false);
    expect(completeWithdrawalSchema.safeParse({ ...input, confirmed: true }).success).toBe(true);
  });
  it("rejects invalid monetary amounts", () => {
    expect(() => profitSplit(-1)).toThrow();
    expect(() => profitSplit(1.001)).toThrow();
    expect(() => profitSplit(Infinity)).toThrow();
  });
  it("counts actual receipts rather than the calculated company share", () => {
    const done = { ...base(), payment_status: "Completed", company_share: 400, amount_received: 375 };
    const next = { ...base(), withdrawal_number: 2, scheduled_date: "2027-02-01" };
    expect(withdrawalStatistics([client], [done, next], "2027-01-15")).toEqual({ totalClients: 1, dueThisMonth: 1, upcoming: 1, overdue: 0, completed: 1, received: 375, netWithdrawn: 0, clientPaid: 0 });
  });
  it("keeps other clients independent and excludes deleted clients from totals", () => {
    const other = { ...client, id: "00000000-0000-4000-8000-000000000002", joined: "2026-12-15" };
    const removed = { ...base(), client_id: "removed", payment_status: "Completed", amount_received: 500 };
    expect(withdrawalStatistics([client, other], [removed], "2027-01-10")).toEqual({ totalClients: 2, dueThisMonth: 2, upcoming: 1, overdue: 1, completed: 0, received: 0, netWithdrawn: 0, clientPaid: 0 });
  });
  it("totals completed net profit before the split, excluding pending and removed clients", () => {
    const done = { ...base(), payment_status: "Completed", net_profit: 800.01 };
    const pending = { ...base(), net_profit: 900 };
    const removed = { ...done, client_id: "removed", net_profit: 500 };
    expect(withdrawalStatistics([client], [done, pending, removed], "2027-01-15").netWithdrawn).toBe(800.01);
  });
  it("totals recorded completed client shares without substituting company receipts", () => {
    const done = { ...base(), payment_status: "Completed", client_share: 400.01, amount_received: 375 };
    const second = { ...done, withdrawal_number: 2, client_share: 0.1 };
    const pending = { ...base(), client_share: 900 };
    const removed = { ...done, client_id: "removed", client_share: 500 };
    expect(withdrawalStatistics([client], [done, second, pending, removed], "2027-01-15").clientPaid).toBe(400.11);
  });
});
