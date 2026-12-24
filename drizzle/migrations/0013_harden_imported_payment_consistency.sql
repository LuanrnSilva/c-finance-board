DO $$ DECLARE def text; BEGIN
 SELECT pg_get_functiondef('public.set_expense_occurrence_paid(uuid,boolean)'::regprocedure) INTO def;
 def := replace(def, 'IF auth.uid() IS NULL THEN', 'IF _paid IS NULL THEN RAISE EXCEPTION ''Pagamento obrigatório''; END IF; IF auth.uid() IS NULL THEN');
 def := replace(def, 'to_date(e.start_month,''YYYY-MM'')', '(SELECT min(month) FROM public.expense_occurrences WHERE expense_id=e.id)');
 EXECUTE def;
END $$;
CREATE FUNCTION public.guard_imported_transaction_link() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.expense_occurrence_id IS DISTINCT FROM OLD.expense_occurrence_id THEN RAISE EXCEPTION 'Não é possível alterar o vínculo da parcela importada'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_imported_transaction_link BEFORE UPDATE OF expense_occurrence_id ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.guard_imported_transaction_link();