import { describe, expect, it } from "vitest";
import { dashboardOverview, type DashboardOverviewClient } from "@/lib/dashboard-overview";
import type { WithdrawalRecord } from "@/lib/withdrawals";

const clients: DashboardOverviewClient[] = [
  { id: "00000000-0000-4000-8000-000000000001", name: "Active One", account: "DEMO-1", joined: "2026-01-01", accountStatus: "Active", initialDeposit: 10000, additionalDeposit: 2500, vpsCharge: 50 },
  { id: "00000000-0000-4000-8000-000000000002", name: "Active Two", account: "DEMO-2", joined: "2026-02-01", accountStatus: "Active", initialDeposit: 5000, additionalDeposit: 0, vpsCharge: 75 },
  { id: "00000000-0000-4000-8000-000000000003", name: "Inactive", account: "DEMO-3", joined: "2026-03-01", accountStatus: "Inactive", initialDeposit: 7500, additionalDeposit: 500, vpsCharge: 40 },
];

const completed: WithdrawalRecord = {
  id: "10000000-0000-4000-8000-000000000001", workspace_id: "", client_id: clients[0]!.id,
  joined_date: "2026-01-01", withdrawal_number: 1, scheduled_date: "2026-02-01", actual_completion_date: "2026-02-01",
  payment_status: "Completed", gross_profit: 900, net_profit: 800.01, client_share: 400.01, company_share: 400,
  amount_received: 375, transaction_reference: "TX-1", notes: "", created_at: "2026-02-01T00:00:00.000Z",
};

describe("Main dashboard Business Overview", () => {
  it("counts all clients and only active accounts", () => {
    expect(dashboardOverview(clients, [], "2026-12-14")).toMatchObject({ count: 3, active: 2 });
  });

  it("adds initial and additional deposits across current clients", () => {
    expect(dashboardOverview(clients, [], "2026-12-14").deposit).toBe(25500);
  });

  it("adds VPS charges for active accounts only", () => {
    expect(dashboardOverview(clients, [], "2026-12-14").vps).toBe(125);
  });

  it("uses actual company receipts and recorded client shares from completed withdrawals", () => {
    const pending = { ...completed, id: "10000000-0000-4000-8000-000000000002", payment_status: "Pending", amount_received: 999, client_share: 999 };
    expect(dashboardOverview(clients, [completed, pending], "2026-12-14")).toMatchObject({ companyReceived: 375, clientPaid: 400.01 });
  });

  it("includes only actual company profit-share receipts in Total Company Revenue, keeping VPS charges separate", () => {
    expect(dashboardOverview(clients, [completed], "2026-12-14")).toMatchObject({ companyRevenue: 375, companyReceived: 375, vps: 125 });
  });

  it("shows zero company revenue when no withdrawals are completed, even with VPS charges", () => {
    expect(dashboardOverview(clients, [], "2026-12-14")).toMatchObject({ companyRevenue: 0, vps: 125 });
  });
});
