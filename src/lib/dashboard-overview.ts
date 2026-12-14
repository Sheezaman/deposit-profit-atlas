import { withdrawalStatistics, type WithdrawalClient, type WithdrawalRecord } from "@/lib/withdrawals";

export type DashboardOverviewClient = WithdrawalClient & {
  accountStatus: string;
  initialDeposit: number;
  additionalDeposit: number;
  vpsCharge: number;
};

export function dashboardOverview(clients: DashboardOverviewClient[], records: WithdrawalRecord[], today: string) {
  const active = clients.filter((client) => client.accountStatus === "Active");
  const deposit = clients.reduce((sum, client) => sum + client.initialDeposit + client.additionalDeposit, 0);
  const vps = active.reduce((sum, client) => sum + client.vpsCharge, 0);
  const withdrawals = withdrawalStatistics(clients, records, today);
  return {
    count: clients.length,
    active: active.length,
    deposit,
    vps,
    companyReceived: withdrawals.received,
    clientPaid: withdrawals.clientPaid,
    companyRevenue: Math.round((withdrawals.received + vps) * 100) / 100,
  };
}
