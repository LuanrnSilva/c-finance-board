import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { format, addMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Loader2, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ImportExpensesDialog } from "@/components/expenses/ImportExpensesDialog";
import { useImportedExpenses } from "@/hooks/useImportedExpenses";
import { importedMonthSummary, installmentLabel, occurrencesInMonth } from "@/lib/importedExpenses";
const formatCurrency = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const typeLabel = { avulsa: "Avulsa", parcelada: "Parcelada", recorrente: "Recorrente" } as const;

export default function Imported() {
  const [params, setParams] = useSearchParams();
  const rawMonth = params.get("mes");
  const month = rawMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) ? rawMonth : format(new Date(), "yyyy-MM");
  const [y, m] = month.split("-").map(Number);
  const current = new Date(y, m - 1, 1);
  const go = (n: number) => setParams({ mes: format(addMonths(current, n), "yyyy-MM") }, { replace: true });
  const { occurrences, loading, error, refetch, setPaid, removeExpense } = useImportedExpenses();
  const list = useMemo(
    () => occurrencesInMonth(occurrences, y, m - 1).sort((a, b) => (a.expense.due_day ?? 0) - (b.expense.due_day ?? 0)),
    [occurrences, y, m]
  );
  const s = importedMonthSummary(occurrences, y, m - 1);
  const label = format(current, "MMMM 'de' yyyy", { locale: ptBR });

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Gastos importados</h1>
            <p className="text-muted-foreground">Marque cada parcela como paga para lançá-la no saldo e nos relatórios. O lançamento usa a data do vencimento e a categoria Outros.</p>
          </div>
          <ImportExpensesDialog />
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" size="icon" aria-label="Mês anterior" onClick={() => go(-1)}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="font-semibold capitalize">{label}</span>
          <Button variant="outline" size="icon" aria-label="Próximo mês" onClick={() => go(1)}><ChevronRight className="w-4 h-4" /></Button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[["Total do mês", s.total, ""], ["Pago", s.paid, "text-success"], ["A pagar", s.pending, "text-destructive"]].map(([t, v, c]) => (
            <Card key={t as string}><CardContent className="p-3 sm:p-4">
              <p className="text-xs text-muted-foreground">{t}</p>
              <p className={`text-base sm:text-xl font-bold ${c}`}>{formatCurrency(v as number)}</p>
            </CardContent></Card>
          ))}
        </div>

        <Card>
          <CardHeader><CardTitle className="text-lg">{s.count} {s.count === 1 ? "item" : "itens"} · {s.pendingCount} a pagar</CardTitle></CardHeader>
          <CardContent className="px-3 sm:px-6 space-y-1">
            {loading ? <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            : error ? <div role="alert" className="text-center py-8"><p>Não foi possível carregar os gastos.</p><Button variant="outline" onClick={() => void refetch()}>Tentar novamente</Button></div>
            : list.length === 0 ? <p className="text-center py-8 text-muted-foreground">Nenhum gasto importado neste mês.</p>
            : list.map((o) => {
              const inst = installmentLabel(o);
              return (
                <div key={o.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                  <Checkbox className="h-6 w-6" checked={o.paid} aria-label={`Pago: ${o.expense.description}`}
                    disabled={setPaid.isPending} onCheckedChange={(v) => setPaid.mutate({ id: o.id, paid: v === true })} />
                  <div className="flex-1 min-w-0">
                    <p className={`font-medium truncate ${o.paid ? "line-through text-muted-foreground" : ""}`}>{o.expense.description}</p>
                    <div className="flex flex-wrap gap-1 text-xs text-muted-foreground items-center">
                      {o.expense.due_day && <span>Dia {o.expense.due_day}</span>}
                      <Badge variant="secondary">{inst ?? typeLabel[o.expense.type]}</Badge>
                      {o.expense.source && <span>· {o.expense.source}</span>}
                      {o.expense.responsible && <span>· {o.expense.responsible}</span>}
                    </div>
                  </div>
                  <span className="font-semibold whitespace-nowrap">{formatCurrency(Number(o.expense.amount))}</span>
                  <Button variant="ghost" size="icon" aria-label="Excluir gasto importado"
                    onClick={() => { if (confirm("Excluir este gasto e todas as suas parcelas? Pagamentos já lançados também serão removidos.")) removeExpense.mutate(o.expense.id); }}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
