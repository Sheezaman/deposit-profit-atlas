import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ data: {} as { passwordTag?: string } }));
vi.mock("@tanstack/react-start/server", () => ({
  setResponseHeader: vi.fn(),
  useSession: async () => ({ data: state.data,
    update: async (data: { passwordTag: string }) => { state.data = data; },
    clear: async () => { state.data = {}; },
  }),
}));
import { clearGate, dashboardStore, gateIsUnlocked, passwordMatches, unlockPassword } from "@/lib/gate.server";

describe("Shared dashboard password", () => {
  beforeEach(() => {
    state.data = {};
    vi.stubEnv("SITE_PASSWORD", "unit-test-password");
    vi.stubEnv("SESSION_SECRET", "unit-test-encryption-key-with-at-least-32-characters");
  });
  afterEach(() => vi.unstubAllEnvs());
  it("rejects an incorrect password and does not unlock saved records", async () => {
    expect(await unlockPassword("wrong")).toEqual({ ok: false });
    expect(await gateIsUnlocked()).toBe(false);
    await expect(dashboardStore()).rejects.toThrow("Unlock the dashboard");
  });
  it("unlocks with the shared password without an account", async () => {
    expect(await unlockPassword("unit-test-password")).toEqual({ ok: true });
    expect(await gateIsUnlocked()).toBe(true);
  });
  it("locks the saved history again", async () => {
    await unlockPassword("unit-test-password");
    await clearGate();
    expect(await gateIsUnlocked()).toBe(false);
  });
  it("revokes existing sessions when the password changes", async () => {
    await unlockPassword("unit-test-password");
    vi.stubEnv("SITE_PASSWORD", "changed-unit-test-password");
    expect(await gateIsUnlocked()).toBe(false);
  });
  it("compares passwords of different lengths without accepting them", () => {
    expect(passwordMatches("short", "longer-password")).toBe(false);
  });
});