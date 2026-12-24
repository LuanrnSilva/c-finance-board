import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import type { ImportedOccurrence } from "@/lib/importedExpenses";

export function useImportedExpenses() {
  const { householdId } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const key = ["imported-expenses", householdId];

  const query = useQuery({
    queryKey: key,
    enabled: !!householdId,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("expense_occurrences")
        .select("id, month, paid, expense:expenses(id, description, amount, due_day, responsible, source, type, installment_current, installment_total, start_month)")
        .order("month");
      if (error) throw error;
      return (data ?? []).filter((o: any) => o.expense) as unknown as ImportedOccurrence[];
    },
  });

  const setPaid = useMutation({
    mutationFn: async ({ id, paid }: { id: string; paid: boolean }) => {
      const { error } = await supabase.rpc("set_expense_occurrence_paid", { _id: id, _paid: paid });
      if (error) throw error;
    },
    onMutate: async ({ id, paid }) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<ImportedOccurrence[]>(key);
      qc.setQueryData<ImportedOccurrence[]>(key, (old) => old?.map((o) => (o.id === id ? { ...o, paid } : o)));
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      qc.setQueryData(key, ctx?.prev);
      toast({ title: "Erro ao atualizar pagamento", description: e.message, variant: "destructive" });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });

  const removeExpense = useMutation({
    mutationFn: async (expenseId: string) => {
      const { error } = await supabase.from("expenses").delete().eq("id", expenseId);
      if (error) throw error;
    },
    onError: (e: Error) => toast({ title: "Erro ao excluir", description: e.message, variant: "destructive" }),
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });

  return { occurrences: query.data ?? [], loading: query.isLoading, error: query.error, refetch: query.refetch, setPaid, removeExpense };
}
