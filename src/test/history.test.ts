import { describe, expect, it } from "vitest";
import { addMonth, depositTotals, nextCoverage, vpsSummary, vpsPayer } from "@/lib/history";

describe("deposit history", () => {
  it("adds up Rafeek's example: 2,000 initial + 5,000 + 4,000 additional = 11,000", () => {
    expect(depositTotals([
      { amount: 2000, kind: "Initial" }, { amount: 5000, kind: "Additional" }, { amount: 4000, kind: "Additional" },
    ])).toEqual({ initial: 2000, additional: 9000, total: 11000 });
  });
});

describe("VPS payment history", () => {
  it("first payment on 10 Dec covers 10 Dec – 10 Jan", () => {
    expect(nextCoverage([], null, "2026-12-10")).toEqual({ start: "2026-12-10", end: "2027-01-10" });
  });
  it("treats a blank dashboard due date as missing for the first payment", () => {
    expect(nextCoverage([], "", "2026-12-10")).toEqual({ start: "2026-12-10", end: "2027-01-10" });
  });
  it("second payment continues from the previous coverage: 10 Jan – 10 Feb", () => {
    expect(nextCoverage([{ paid_on: "2026-12-10", coverage_end: "2027-01-10" }], null, "2027-01-08"))
      .toEqual({ start: "2027-01-10", end: "2027-02-10" });
  });
  it("next due date is the end of the latest coverage", () => {
    expect(vpsSummary([
      { paid_on: "2026-12-10", coverage_end: "2027-01-10" }, { paid_on: "2027-01-10", coverage_end: "2027-02-10" },
    ])).toEqual({ lastPaid: "2027-01-10", nextDue: "2027-02-10" });
  });
  it("clamps month ends", () => {
    expect(addMonth("2027-01-31")).toBe("2027-02-28");
  });
});

describe("VPS payer", () => {
  it.each(["Client", "Admin"])("allows %s as who paid", (payer) => {
    expect(vpsPayer.parse(payer)).toBe(payer);
  });
  it("requires one of the two payer choices", () => {
    expect(vpsPayer.safeParse("").success).toBe(false);
    expect(vpsPayer.safeParse("Other").success).toBe(false);
  });
});
