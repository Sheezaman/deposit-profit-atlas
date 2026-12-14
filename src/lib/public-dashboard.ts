import type { Tables } from "@/integrations/supabase/types";
import { depositTotals, vpsSummary, type DepositKind, type VpsPayer } from "@/lib/history";

type ClientRow = Tables<"clients">;
type DepositRow = Tables<"deposits">;
type VpsPaymentRow = Tables<"vps_payments">;

type ClientInput = Omit<ClientRow, "id" | "created_at" | "user_id" | "profit_share_amount" | "referral_amount">;
type DemoState = { clients: ClientRow[]; deposits: DepositRow[]; vpsPayments: VpsPaymentRow[] };

const STORAGE_KEY = "synthicatorx-public-demo-v1";
const demoUser = "public-example";
const createdAt = "2026-01-01T00:00:00.000Z";
const ids = {
  ava: "00000000-0000-4000-8000-000000000001",
  noah: "00000000-0000-4000-8000-000000000002",
  sophia: "00000000-0000-4000-8000-000000000003",
};

const seed: DemoState = {
  clients: [
    {
      id: ids.ava, user_id: demoUser, created_at: createdAt, name: "Ava Thompson (Example)", account: "DEMO-1001",
      whatsapp: "+1 202-555-0101", email: "ava@example.com", broker: "Example Broker", joined: "2026-01-10",
      agreement: "Signed", initial_deposit: 10000, additional_deposit: 2500, account_status: "Active", algo_fee_paid: "Yes",
      last_payment: "2026-12-01", next_vps: "2027-01-01", vps_charge: 50, profit_period: "Monthly", profit_share_pct: 20,
      profit_settlement: "2026-12-31", referred_through: "Example Partner", referral_pct: 5, cancellation: null,
      profit_share_amount: 0, referral_amount: 0,
    },
    {
      id: ids.noah, user_id: demoUser, created_at: createdAt, name: "Noah Williams (Example)", account: "DEMO-1002",
      whatsapp: "+1 202-555-0102", email: "noah@example.com", broker: "Sample Markets", joined: "2026-03-18",
      agreement: "Signed", initial_deposit: 5000, additional_deposit: 0, account_status: "Active", algo_fee_paid: "Yes",
      last_payment: "2026-10-10", next_vps: "2026-11-10", vps_charge: 75, profit_period: "Quarterly", profit_share_pct: 25,
      profit_settlement: "2026-12-31", referred_through: "", referral_pct: 0, cancellation: null,
      profit_share_amount: 0, referral_amount: 0,
    },
    {
      id: ids.sophia, user_id: demoUser, created_at: createdAt, name: "Sophia Chen (Example)", account: "DEMO-1003",
      whatsapp: "+1 202-555-0103", email: "sophia@example.com", broker: "Demo Trading", joined: "2026-08-05",
      agreement: "Pending", initial_deposit: 7500, additional_deposit: 0, account_status: "Inactive", algo_fee_paid: "No",
      last_payment: null, next_vps: null, vps_charge: 40, profit_period: "Monthly", profit_share_pct: 20,
      profit_settlement: null, referred_through: "Ava Thompson (Example)", referral_pct: 5, cancellation: null,
      profit_share_amount: 0, referral_amount: 0,
    },
  ],
  deposits: [
    { id: "10000000-0000-4000-8000-000000000001", user_id: demoUser, client_id: ids.ava, created_at: createdAt, deposit_date: "2026-01-10", amount: 10000, kind: "Initial", is_opening_balance: false },
    { id: "10000000-0000-4000-8000-000000000002", user_id: demoUser, client_id: ids.ava, created_at: createdAt, deposit_date: "2026-06-15", amount: 2500, kind: "Additional", is_opening_balance: false },
    { id: "10000000-0000-4000-8000-000000000003", user_id: demoUser, client_id: ids.noah, created_at: createdAt, deposit_date: "2026-03-18", amount: 5000, kind: "Initial", is_opening_balance: false },
    { id: "10000000-0000-4000-8000-000000000004", user_id: demoUser, client_id: ids.sophia, created_at: createdAt, deposit_date: "2026-08-05", amount: 7500, kind: "Initial", is_opening_balance: false },
  ],
  vpsPayments: [
    { id: "20000000-0000-4000-8000-000000000001", user_id: demoUser, client_id: ids.ava, created_at: createdAt, paid_on: "2026-12-01", amount: 50, coverage_start: "2026-12-01", coverage_end: "2027-01-01", who_paid: "Client" },
    { id: "20000000-0000-4000-8000-000000000002", user_id: demoUser, client_id: ids.noah, created_at: createdAt, paid_on: "2026-10-10", amount: 75, coverage_start: "2026-10-10", coverage_end: "2026-11-10", who_paid: "Admin" },
  ],
};

let memoryState: DemoState | null = null;
const freshSeed = (): DemoState => JSON.parse(JSON.stringify(seed)) as DemoState;
const newId = () => crypto.randomUUID();

function readState(): DemoState {
  if (memoryState) return memoryState;
  if (typeof window !== "undefined") {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        memoryState = JSON.parse(saved) as DemoState;
        return memoryState;
      }
    } catch {
      // The in-memory examples still work when browser storage is unavailable.
    }
  }
  memoryState = freshSeed();
  writeState(memoryState);
  return memoryState;
}

function writeState(state: DemoState) {
  memoryState = state;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Keep the current session usable even if storage is full or disabled.
  }
}

function syncDeposits(state: DemoState, clientId: string) {
  const rows = state.deposits.filter((row) => row.client_id === clientId);
  const totals = depositTotals(rows.map((row) => ({ amount: Number(row.amount), kind: row.kind as DepositKind })));
  const client = state.clients.find((row) => row.id === clientId);
  if (client) {
    client.initial_deposit = totals.initial;
    client.additional_deposit = totals.additional;
  }
}

function syncVps(state: DemoState, clientId: string) {
  const rows = state.vpsPayments.filter((row) => row.client_id === clientId);
  const summary = vpsSummary(rows);
  const client = state.clients.find((row) => row.id === clientId);
  if (client) {
    client.last_payment = summary.lastPaid;
    client.next_vps = summary.nextDue;
  }
}

export async function getClients() {
  return readState().clients;
}

export async function saveClient({ data }: { data: { id: string | null; client: ClientInput } }) {
  const state = readState();
  if (data.id) {
    const index = state.clients.findIndex((row) => row.id === data.id);
    if (index < 0) throw new Error("Example client not found.");
    const existing = state.clients[index];
    if (!existing) throw new Error("Example client not found.");
    state.clients[index] = { ...existing, ...data.client };
    writeState(state);
    return { id: data.id };
  }
  const id = newId();
  const timestamp = new Date().toISOString();
  state.clients.push({ ...data.client, id, user_id: demoUser, created_at: timestamp, profit_share_amount: 0, referral_amount: 0 });
  const openingDate = data.client.joined ?? timestamp.slice(0, 10);
  if (data.client.initial_deposit > 0) {
    state.deposits.push({ id: newId(), user_id: demoUser, client_id: id, created_at: timestamp, deposit_date: openingDate, amount: data.client.initial_deposit, kind: "Initial", is_opening_balance: true });
  }
  if (data.client.additional_deposit > 0) {
    state.deposits.push({ id: newId(), user_id: demoUser, client_id: id, created_at: timestamp, deposit_date: openingDate, amount: data.client.additional_deposit, kind: "Additional", is_opening_balance: true });
  }
  writeState(state);
  return { id };
}

export async function deleteClient({ data }: { data: { id: string } }) {
  const state = readState();
  state.clients = state.clients.filter((row) => row.id !== data.id);
  state.deposits = state.deposits.filter((row) => row.client_id !== data.id);
  state.vpsPayments = state.vpsPayments.filter((row) => row.client_id !== data.id);
  writeState(state);
  return { ok: true };
}

export async function getDeposits({ data }: { data: { clientId: string } }) {
  return readState().deposits.filter((row) => row.client_id === data.clientId).sort((a, b) => a.deposit_date.localeCompare(b.deposit_date));
}

export async function getVpsHistory({ data }: { data: { clientId: string } }) {
  return readState().vpsPayments.filter((row) => row.client_id === data.clientId).sort((a, b) => a.paid_on.localeCompare(b.paid_on));
}

export async function addDeposit({ data }: { data: { client_id: string; deposit_date: string; amount: number; kind: DepositKind } }) {
  const state = readState();
  if (!state.clients.some((row) => row.id === data.client_id)) throw new Error("Example client not found.");
  state.deposits.push({ ...data, id: newId(), user_id: demoUser, created_at: new Date().toISOString(), is_opening_balance: false });
  syncDeposits(state, data.client_id);
  writeState(state);
  return { ok: true };
}

export async function addVpsPayment({ data }: { data: { client_id: string; paid_on: string; amount: number; who_paid: VpsPayer; coverage_start: string; coverage_end: string } }) {
  const state = readState();
  if (!state.clients.some((row) => row.id === data.client_id)) throw new Error("Example client not found.");
  state.vpsPayments.push({ ...data, id: newId(), user_id: demoUser, created_at: new Date().toISOString() });
  syncVps(state, data.client_id);
  writeState(state);
  return { ok: true };
}

export async function removeHistory({ data }: { data: { id: string; table: "deposits" | "vps_payments" } }) {
  const state = readState();
  if (data.table === "deposits") {
    const entry = state.deposits.find((row) => row.id === data.id);
    state.deposits = state.deposits.filter((row) => row.id !== data.id);
    if (entry) syncDeposits(state, entry.client_id);
  } else {
    const entry = state.vpsPayments.find((row) => row.id === data.id);
    state.vpsPayments = state.vpsPayments.filter((row) => row.id !== data.id);
    if (entry) syncVps(state, entry.client_id);
  }
  writeState(state);
  return { ok: true };
}

export async function getVpsClients() {
  return readState().clients.map(({ id, name, account, vps_charge, last_payment, next_vps }) => ({ id, name, account, vps_charge, last_payment, next_vps }));
}

export async function updateVpsPayment({ data }: { data: { id: string; monthlyFee: number; lastPaid: string | null; nextDue: string | null } }) {
  const state = readState();
  const client = state.clients.find((row) => row.id === data.id);
  if (!client) throw new Error("Example client not found.");
  client.vps_charge = data.monthlyFee;
  client.last_payment = data.lastPaid;
  client.next_vps = data.nextDue;
  writeState(state);
  return { saved: true };
}
