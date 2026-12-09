import { describe, expect, it } from "vitest";
import { vpsStatus } from "@/lib/vps-status";

describe("Automatic VPS status", () => {
  it("marks a paid account with a past due date as Overdue", () => {
    expect(vpsStatus("2026-11-01", "2026-12-01", "2026-12-09")).toBe("Overdue");
  });
  it("marks a payment with a future due date as Paid", () => {
    expect(vpsStatus("2026-12-01", "2027-01-01", "2026-12-09")).toBe("Paid");
  });
  it("does not mark today's due date as overdue", () => {
    expect(vpsStatus("2026-11-09", "2026-12-09", "2026-12-09")).toBe("Paid");
  });
  it("marks missing payment or due dates as Pending", () => {
    expect(vpsStatus(null, "2026-12-01", "2026-12-09")).toBe("Pending");
    expect(vpsStatus("2026-12-01", null, "2026-12-09")).toBe("Pending");
    expect(vpsStatus(null, null, "2026-12-09")).toBe("Pending");
  });
});