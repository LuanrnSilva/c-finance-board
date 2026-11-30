import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useImportedExpenses } from "@/hooks/useImportedExpenses";
import { importedMonthSummary } from "@/lib/importedExpenses";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function ImportedSummary({ year, month }: { year: number; month: number }) {
  const { occurrences } = useImportedExpenses();
  const s = importedMonthSummary(occurrences, year, month);
  const mes = `${year}-${String(month + 1).padStart(2, "0")}`;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg">Gastos importados</CardTitle>
        <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground" asChild>
          <Link to={`/imported?mes=${mes}`}>Ver <ChevronRight className="w-4 h-4" /></Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {s.count === 0 ? <p className="text-sm text-muted-foreground">Nenhum gasto importado neste mês.</p> : <>
          <p className="text-2xl font-bold">{brl(s.total)}</p>
          <Progress value={s.total ? (s.paid / s.total) * 100 : 0} />
          <div className="flex justify-between text-sm">
            <span className="text-success">Pago {brl(s.paid)}</span>
            <span className="text-destructive">A pagar {brl(s.pending)} ({s.pendingCount})</span>
          </div>
        </>}
      </CardContent>
    </Card>
  );
}
