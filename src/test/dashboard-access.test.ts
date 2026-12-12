import { describe, expect, it, vi } from "vitest";
import { loadPrivateRows } from "@/lib/dashboard-access";

describe("public dashboard preview", () => {
  it("does not request or expose saved records without a session", async () => {
    const load = vi.fn(async () => [{ name: "Private client" }]);
    expect(await loadPrivateRows(null, load)).toEqual([]);
    expect(load).not.toHaveBeenCalled();
  });
  it("keeps existing authenticated records available", async () => {
    const load = vi.fn(async () => [{ name: "Own client" }]);
    expect(await loadPrivateRows("verified-user", load)).toEqual([{ name: "Own client" }]);
    expect(load).toHaveBeenCalledOnce();
  });
});
