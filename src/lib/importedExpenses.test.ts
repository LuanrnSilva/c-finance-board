import { describe, it, expect } from "vitest";
import { importedMonthSummary, installmentLabel, type ImportedOccurrence } from "./importedExpenses";

const occ = (month: string, amount: number, paid: boolean, extra: Partial<ImportedOccurrence["expense"]> = {}): ImportedOccurrence => ({
  id: month + amount, month, paid,
  expense: { id: "e", description: "x", amount, due_day: 10, responsible: null, source: null, type: "avulsa", installment_current: null, installment_total: null, start_month: null, ...extra },
});

describe("imported expenses", () => {
  it("splits month total into paid and pending", () => {
    const s = importedMonthSummary([occ("2026-11-01", 100, true), occ("2026-11-01", 50, false), occ("2026-12-01", 70, false)], 2026, 10);
    expect(s).toMatchObject({ total: 150, paid: 100, pending: 50, pendingCount: 1 });
  });
  it("computes installment number for later months", () => {
    expect(installmentLabel(occ("2027-01-01", 10, false, { type: "parcelada", installment_current: 18, installment_total: 84, start_month: "2026-11" }))).toBe("20/84");
  });
});
