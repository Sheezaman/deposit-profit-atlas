import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ data: {} as { workspaceId?: string }, update: vi.fn(), useSession: vi.fn(), admin: {} }));
vi.mock("@tanstack/react-start/server", () => ({
  setResponseHeader: vi.fn(), useSession: mocks.useSession,
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: mocks.admin }));
import { exampleWithdrawalStore } from "@/lib/withdrawals.server";

describe("Example withdrawal workspace isolation", () => {
  beforeEach(() => {
    mocks.data = {};
    mocks.update.mockReset();
    mocks.useSession.mockImplementation(async () => ({ data: mocks.data, update: mocks.update }));
    vi.stubEnv("SESSION_SECRET", "test-session-secret-with-more-than-32-characters");
    vi.stubEnv("DASHBOARD_OWNER_ID", "private-owner-must-not-be-used");
  });
  afterEach(() => vi.unstubAllEnvs());
  it("mints an independent workspace rather than using the private client owner", async () => {
    const first = await exampleWithdrawalStore();
    const second = await exampleWithdrawalStore();
    expect(first.workspaceId).toMatch(/^[0-9a-f-]{36}$/);
    expect(first.workspaceId).not.toBe(second.workspaceId);
    expect(first.workspaceId).not.toBe("private-owner-must-not-be-used");
    expect(mocks.update).toHaveBeenCalledWith({ workspaceId: first.workspaceId });
  });
  it("reuses only the verified workspace in the encrypted session", async () => {
    mocks.data = { workspaceId: "00000000-0000-4000-8000-000000000099" };
    expect((await exampleWithdrawalStore()).workspaceId).toBe(mocks.data.workspaceId);
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.useSession).toHaveBeenCalledWith(expect.objectContaining({ name: "synthicatorx-example-withdrawals", cookie: expect.objectContaining({ httpOnly: true, secure: true, sameSite: "none" }) }));
  });
  it("fails closed if the workspace encryption key is unavailable", async () => {
    vi.stubEnv("SESSION_SECRET", "");
    await expect(exampleWithdrawalStore()).rejects.toThrow("not configured");
  });
});
