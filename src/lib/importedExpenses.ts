export interface ImportedOccurrence {
  id: string;
  month: string; // YYYY-MM-DD (first of month)
  paid: boolean;
  expense: {
    id: string;
    description: string;
    amount: number;
    due_day: number | null;
    responsible: string | null;
    source: string | null;
    type: "avulsa" | "parcelada" | "recorrente";
    installment_current: number | null;
    installment_total: number | null;
    start_month: string | null;
  };
}

export const monthKey = (year: number, month: number) => `${year}-${String(month + 1).padStart(2, "0")}`;

export const occurrencesInMonth = (occ: ImportedOccurrence[], year: number, month: number) =>
  occ.filter((o) => o.month.slice(0, 7) === monthKey(year, month));

/** Imported commitments for a month: paid ones already exist as transactions, pending ones are still due. */
export function importedMonthSummary(occ: ImportedOccurrence[], year: number, month: number) {
  const list = occurrencesInMonth(occ, year, month);
  const sum = (xs: ImportedOccurrence[]) => xs.reduce((s, o) => s + Number(o.expense.amount), 0);
  const paid = sum(list.filter((o) => o.paid));
  const pending = sum(list.filter((o) => !o.paid));
  return { total: paid + pending, paid, pending, count: list.length, pendingCount: list.filter((o) => !o.paid).length };
}

/** Installment label like "19/84" for a given occurrence month. */
export function installmentLabel(o: ImportedOccurrence) {
  const e = o.expense;
  if (e.type !== "parcelada" || !e.installment_total || !e.installment_current) return null;
  const [sy, sm] = (e.start_month ?? o.month.slice(0, 7)).split("-").map(Number);
  const [y, m] = o.month.split("-").map(Number);
  return `${e.installment_current + (y - sy) * 12 + (m - sm)}/${e.installment_total}`;
}
