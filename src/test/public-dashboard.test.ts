import { beforeEach, describe, expect, it, vi } from "vitest";

async function loadStore() {
  return import("@/lib/public-dashboard");
}

beforeEach(() => {
  window.localStorage.clear();
  vi.resetModules();
});

describe("public example dashboard", () => {
  it("opens with clearly fictional clients and no private saved-record owner", async () => {
    const { getClients } = await loadStore();
    const clients = await getClients();

    expect(clients).toHaveLength(3);
    expect(clients.every((client) => client.name.includes("Example"))).toBe(true);
    expect(clients.every((client) => client.email.endsWith("@example.com"))).toBe(true);
    expect(clients.every((client) => client.user_id === "public-example")).toBe(true);
  });

  it("keeps a newly added example client after the store reloads", async () => {
    const store = await loadStore();
    const first = (await store.getClients())[0];
    expect(first).toBeDefined();
    if (!first) return;
    const draft = { ...first, name: "Browser Persistence Example" };

    await store.saveClient({ data: { id: null, client: draft } });
    vi.resetModules();
    const reloaded = await loadStore();

    expect((await reloaded.getClients()).some((client) => client.name === "Browser Persistence Example")).toBe(true);
  });

  it("keeps a new client's opening deposit when an additional deposit is added", async () => {
    const store = await loadStore();
    const first = (await store.getClients())[0];
    expect(first).toBeDefined();
    if (!first) return;
    const draft = { ...first, name: "Opening Deposit Example", joined: "2026-12-14", initial_deposit: 100, additional_deposit: 0 };
    const { id } = await store.saveClient({ data: { id: null, client: draft } });

    await store.addDeposit({ data: { client_id: id, deposit_date: "2026-12-14", amount: 25, kind: "Additional" } });

    const saved = (await store.getClients()).find((client) => client.id === id);
    expect(saved?.initial_deposit).toBe(100);
    expect(saved?.additional_deposit).toBe(25);
  });

  it("saves the selected VPS payer and advances the example next-due date", async () => {
    const store = await loadStore();
    const clientId = "00000000-0000-4000-8000-000000000001";

    await store.addVpsPayment({ data: {
      client_id: clientId, paid_on: "2027-01-01", amount: 50, who_paid: "Admin",
      coverage_start: "2027-01-01", coverage_end: "2027-02-01",
    } });

    const payments = await store.getVpsHistory({ data: { clientId } });
    expect(payments.at(-1)?.who_paid).toBe("Admin");
    expect((await store.getClients()).find((client) => client.id === clientId)?.next_vps).toBe("2027-02-01");
  });
});
