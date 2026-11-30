import { countsTowardTotals } from "@/types/transaction";
import { useRecurringExpenses } from "@/hooks/useRecurringExpenses";
import { RecurringExpensesCard } from "@/components/reports/RecurringExpensesCard";
import { MemberSpendingChart, BalanceEvolutionChart, TopExpensesCard, MonthProjectionCard } from "@/components/reports/AdvancedCharts";
import { useImportedExpenses } from "@/hooks/useImportedExpenses";
import { importedMonthSummary } from "@/lib/importedExpenses";
import { spendingByMember, cumulativeBalance, topExpenses, monthProjection } from "@/lib/reports";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useMemo } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ExpenseChart } from "@/components/dashboard/ExpenseChart";
import { MonthlyChart } from "@/components/dashboard/MonthlyChart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Download, Calendar, Loader2 } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useTransactions } from "@/hooks/useTransactions";
import { useCreditCards } from "@/hooks/useCreditCards";
import { usePeople } from "@/hooks/usePeople";
import { useCategories } from "@/hooks/useCategories";
import { parseLocalDate, colorFromName } from "@/lib/utils";

export default function Reports() {
  const { transactions: allTransactions, loading: transactionsLoading } = useTransactions();
  const transactions = useMemo(() => allTransactions.filter(countsTowardTotals), [allTransactions]);
  const disputedTotal = useMemo(() => allTransactions.filter((t) => t.status === "disputed").reduce((s, t) => s + t.amount, 0), [allTransactions]);
  const { cards, loading: cardsLoading } = useCreditCards();
  const { people, loading: peopleLoading } = usePeople();
  const { categories, loading: categoriesLoading } = useCategories();
  const [period, setPeriod] = useState("3");
  const recurring = useRecurringExpenses(allTransactions);

  const loading = transactionsLoading || cardsLoading || peopleLoading || categoriesLoading;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const periodTransactions = useMemo(() => {
    const months = parseInt(period);
    const now = new Date();
    const cutoff = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return transactions.filter(t => { const d = parseLocalDate(t.date); return d >= cutoff && d <= end; });
  }, [transactions, period]);

  const { user, members } = useAuth();
  const memberList = useMemo(
    () => members.map((m) => ({ user_id: m.user_id, name: m.user_id === user?.id ? "Você" : m.full_name || "Membro" })),
    [members, user?.id]
  );
  const memberData = useMemo(() => spendingByMember(periodTransactions, memberList, parseInt(period)), [periodTransactions, memberList, period]);
  const balanceData = useMemo(() => cumulativeBalance(transactions, parseInt(period)), [transactions, period]);
  const top10 = useMemo(() => topExpenses(periodTransactions), [periodTransactions]);
  const { occurrences: imported } = useImportedExpenses();
  const projection = useMemo(() => {
    const d = new Date();
    return monthProjection(transactions, d, importedMonthSummary(imported, d.getFullYear(), d.getMonth()).pending);
  }, [transactions, imported]);

  const summary = useMemo(() => {
    const income = periodTransactions
      .filter(t => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);
    const expenses = periodTransactions
      .filter(t => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);
    const savings = income - expenses;
    const savingsRate = income > 0 ? (savings / income) * 100 : 0;

    return { income, expenses, savings, savingsRate };
  }, [periodTransactions]);

  const expenseData = useMemo(() => {
    const byCategory: Record<string, number> = {};
    
    periodTransactions
      .filter(t => t.type === "expense")
      .forEach(t => {
        byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
      });

    return Object.entries(byCategory).map(([category, value]) => {
      const name = categories.find(c => c.value === category)?.name || category;
      return { name, value, color: colorFromName(name) };
    });
  }, [periodTransactions, categories]);

  const monthlyData = useMemo(() => {
    const months = parseInt(period);
    const now = new Date();
    const data: { month: string; income: number; expenses: number }[] = [];

    for (let i = months - 1; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = date.toLocaleDateString("pt-BR", { month: "short" });
      const year = date.getFullYear();
      const month = date.getMonth();

      const monthTransactions = transactions.filter(t => {
        const tDate = parseLocalDate(t.date);
        return tDate.getFullYear() === year && tDate.getMonth() === month;
      });

      const income = monthTransactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);
      const expenses = monthTransactions
        .filter(t => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0);

      data.push({ month: monthKey.replace(".", ""), income, expenses });
    }

    return data;
  }, [transactions, period]);

  const cardExpenses = useMemo(() => {
    const byCard: Record<string, { name: string; value: number }> = {};

    periodTransactions
      .filter(t => t.type === "expense" && t.card_brand)
      .forEach(t => {
        const brand = t.card_brand!;
        if (!byCard[brand]) {
          byCard[brand] = { name: brand.charAt(0).toUpperCase() + brand.slice(1), value: 0 };
        }
        byCard[brand].value += t.amount;
      });

    return Object.values(byCard).sort((a, b) => b.value - a.value);
  }, [periodTransactions]);

  const personExpenses = useMemo(() => {
    const byPerson: Record<string, { name: string; value: number }> = {};

    periodTransactions
      .filter(t => t.type === "expense" && t.person_id)
      .forEach(t => {
        const personId = t.person_id!;
        const person = people.find(p => p.id === personId);
        const personName = t.person_name || person?.name || "Desconhecido";
        
        if (!byPerson[personId]) {
          byPerson[personId] = { name: personName, value: 0 };
        }
        byPerson[personId].value += t.amount;
      });

    return Object.values(byPerson).sort((a, b) => b.value - a.value);
  }, [periodTransactions, people]);

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Relatórios</h1>
            <p className="text-muted-foreground">Análise detalhada das suas finanças</p>
            {disputedTotal > 0 && (
              <p className="text-sm text-warning">
                {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(disputedTotal)} em lançamentos contestados (não incluídos nos totais)
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Calendar className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Período" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Último mês</SelectItem>
                <SelectItem value="3">Últimos 3 meses</SelectItem>
                <SelectItem value="6">Últimos 6 meses</SelectItem>
                <SelectItem value="12">Último ano</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" className="gap-2">
              <Download className="w-4 h-4" />
              Exportar PDF
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground mb-1">Receita Total</p>
                  <p className="text-2xl font-bold text-success">{formatCurrency(summary.income)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground mb-1">Despesa Total</p>
                  <p className="text-2xl font-bold text-destructive">{formatCurrency(summary.expenses)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground mb-1">Economia</p>
                  <p className="text-2xl font-bold text-primary">{formatCurrency(summary.savings)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground mb-1">Taxa de Economia</p>
                  <p className="text-2xl font-bold">{summary.savingsRate.toFixed(1)}%</p>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <MonthlyChart data={monthlyData} />
              <ExpenseChart data={expenseData} />
            </div>

            {/* Card Expenses Chart */}
            {cardExpenses.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Gastos por Cartão</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={cardExpenses} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis
                        type="number"
                        tickFormatter={formatCurrency}
                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                        width={80}
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            <MonthProjectionCard {...projection} />
            <BalanceEvolutionChart data={balanceData} />
            <MemberSpendingChart data={memberData} names={memberList.map((m) => m.name)} />
            <TopExpensesCard items={top10} categoryName={(v) => categories.find((c) => c.value === v)?.name || v} />

            <RecurringExpensesCard items={recurring.items} categories={categories} setStatus={recurring.setStatus} />

            {/* Person Expenses Chart */}
            {personExpenses.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Gastos por Pessoa</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={personExpenses} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis
                        type="number"
                        tickFormatter={formatCurrency}
                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                        width={100}
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="value" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
