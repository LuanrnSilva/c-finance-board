ALTER TABLE public.transactions ADD COLUMN expense_occurrence_id uuid REFERENCES public.expense_occurrences(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX transactions_expense_occurrence_uq ON public.transactions(expense_occurrence_id) WHERE expense_occurrence_id IS NOT NULL;
REVOKE UPDATE ON public.expense_occurrences FROM authenticated;

CREATE FUNCTION public.set_expense_occurrence_paid(_id uuid, _paid boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.expense_occurrences%ROWTYPE; e public.expenses%ROWTYPE; c public.credit_cards%ROWTYPE; d date; label text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
 SELECT * INTO o FROM public.expense_occurrences WHERE id=_id FOR UPDATE;
 IF NOT FOUND OR NOT public.is_household_member(o.household_id) THEN RAISE EXCEPTION 'Parcela não encontrada'; END IF;
 IF _paid THEN
  SELECT * INTO e FROM public.expenses WHERE id=o.expense_id;
  SELECT * INTO c FROM public.credit_cards WHERE household_id=o.household_id AND e.source IS NOT NULL
   AND (lower(alias)=lower(trim(e.source)) OR lower(brand)=lower(trim(e.source))) ORDER BY (lower(alias)=lower(trim(e.source))) DESC NULLS LAST LIMIT 1;
  d := public.recurring_month_date(o.month, coalesce(e.due_day, 1));
  label := e.description;
  IF e.type='parcelada' THEN
   label := label || ' (' || (e.installment_current + ((extract(year FROM o.month)-extract(year FROM to_date(e.start_month,'YYYY-MM')))*12 + extract(month FROM o.month)-extract(month FROM to_date(e.start_month,'YYYY-MM')))::int) || '/' || e.installment_total || ')';
  END IF;
  INSERT INTO public.transactions(user_id,household_id,description,amount,category,date,type,credit_card_id,card_brand,expense_occurrence_id)
  VALUES(auth.uid(),o.household_id,left(label,200),e.amount,'other',d,'expense',c.id,c.brand,o.id)
  ON CONFLICT (expense_occurrence_id) WHERE expense_occurrence_id IS NOT NULL DO NOTHING;
 ELSE
  DELETE FROM public.transactions WHERE expense_occurrence_id=o.id;
 END IF;
 UPDATE public.expense_occurrences SET paid=_paid WHERE id=o.id;
END $$;
REVOKE ALL ON FUNCTION public.set_expense_occurrence_paid(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.set_expense_occurrence_paid(uuid,boolean) TO authenticated;

CREATE FUNCTION public.unmark_occurrence_on_tx_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN UPDATE public.expense_occurrences SET paid=false WHERE id=OLD.expense_occurrence_id; RETURN OLD; END $$;
CREATE TRIGGER transactions_unmark_occurrence AFTER DELETE ON public.transactions FOR EACH ROW WHEN (OLD.expense_occurrence_id IS NOT NULL) EXECUTE FUNCTION public.unmark_occurrence_on_tx_delete();