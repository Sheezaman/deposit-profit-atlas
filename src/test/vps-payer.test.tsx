import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VpsHistory } from "@/components/client-history";

const { insert } = vi.hoisted(() => ({ insert: vi.fn(async (_entry: unknown) => ({ ok: true })) }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/dashboard.functions", () => ({
  getVpsHistory: async () => [],
  addVpsPayment: insert,
  getDeposits: async () => [],
  addDeposit: vi.fn(),
  removeHistory: vi.fn(),
}));

afterEach(() => { cleanup(); insert.mockClear(); });

describe("VPS payer selection saving", () => {
  it.each(["Client", "Admin"])("includes %s in the payment being saved", async (payer) => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={qc}><VpsHistory client={{ id: "test-client", name: "Test", vpsCharge: 50, lastPayment: null, nextVps: null }} /></QueryClientProvider>);
    await screen.findByText("No VPS payments recorded yet.");
    expect(screen.getByRole("button", { name: "Add VPS Payment" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Who paid"), { target: { value: payer } });
    fireEvent.click(screen.getByRole("button", { name: "Add VPS Payment" }));
    await waitFor(() => expect(insert).toHaveBeenCalledWith({ data: expect.objectContaining({ who_paid: payer, client_id: "test-client", amount: 50 }) }));
    qc.clear();
  });
});
