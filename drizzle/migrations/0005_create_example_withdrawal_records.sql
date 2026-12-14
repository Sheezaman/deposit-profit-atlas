CREATE TABLE public.withdrawal_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 workspace_id uuid NOT NULL,
 client_id uuid NOT NULL,
 joined_date date NOT NULL,
 withdrawal_number integer NOT NULL CHECK (withdrawal_number > 0),
 scheduled_date date NOT NULL,
 actual_completion_date date,
 gross_profit numeric(14,2),
 net_profit numeric(14,2),
 client_share numeric(14,2),
 company_share numeric(14,2),
 amount_received numeric(14,2),
 payment_status text NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending','Completed')),
 transaction_reference text NOT NULL DEFAULT '',
 notes text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (workspace_id, client_id, withdrawal_number)
);
CREATE INDEX withdrawal_records_workspace_date_idx ON public.withdrawal_records(workspace_id, scheduled_date);
CREATE INDEX withdrawal_records_client_idx ON public.withdrawal_records(client_id);
GRANT ALL ON public.withdrawal_records TO service_role;
ALTER TABLE public.withdrawal_records ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.withdrawal_records IS 'Example-client withdrawals isolated by a server-issued browser workspace cookie; client_id links to browser example clients, never private saved clients. No anon or authenticated access; verified workspace server handlers only.';
CREATE FUNCTION public.withdrawal_anniversary(p_joined date, p_number integer) RETURNS date LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT (date_trunc('month', p_joined) + make_interval(months => p_number) + make_interval(days => least(extract(day from p_joined)::integer, extract(day from (date_trunc('month', p_joined) + make_interval(months => p_number + 1) - interval '1 day'))::integer) - 1))::date;
$$;
REVOKE ALL ON FUNCTION public.withdrawal_anniversary(date,integer) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.withdrawal_anniversary(date,integer) TO service_role;
CREATE FUNCTION public.complete_example_withdrawal(p_workspace uuid, p_client uuid, p_joined date, p_number integer, p_scheduled date, p_actual date, p_gross numeric, p_net numeric, p_received numeric, p_reference text, p_notes text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE current_row public.withdrawal_records%ROWTYPE; anchor_date date; client_amount numeric; company_amount numeric;
BEGIN
 IF p_workspace IS NULL OR p_client IS NULL OR p_joined IS NULL OR p_number IS NULL OR p_number < 1 OR p_number > 1200 OR p_scheduled IS NULL OR p_actual IS NULL OR p_gross IS NULL OR p_net IS NULL OR p_received IS NULL OR p_gross < 0 OR p_net < 0 OR p_received < 0 OR p_actual < p_scheduled OR p_actual > current_date OR p_scheduled > current_date OR length(coalesce(p_reference,'')) > 200 OR length(coalesce(p_notes,'')) > 5000 THEN RAISE EXCEPTION 'Invalid withdrawal confirmation'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_workspace::text || ':' || p_client::text,0));
 SELECT * INTO current_row FROM public.withdrawal_records WHERE workspace_id=p_workspace AND client_id=p_client AND withdrawal_number=p_number FOR UPDATE;
 IF FOUND THEN
  IF current_row.payment_status='Completed' THEN RAISE EXCEPTION 'Withdrawal already completed'; END IF;
  anchor_date:=current_row.joined_date;
 ELSE
  IF p_number<>1 OR EXISTS(SELECT 1 FROM public.withdrawal_records WHERE workspace_id=p_workspace AND client_id=p_client) THEN RAISE EXCEPTION 'Withdrawal schedule changed'; END IF;
  anchor_date:=p_joined;
  INSERT INTO public.withdrawal_records(workspace_id,client_id,joined_date,withdrawal_number,scheduled_date) VALUES(p_workspace,p_client,anchor_date,1,public.withdrawal_anniversary(anchor_date,1));
 END IF;
 IF p_scheduled <> public.withdrawal_anniversary(anchor_date,p_number) OR EXISTS(SELECT 1 FROM public.withdrawal_records WHERE workspace_id=p_workspace AND client_id=p_client AND withdrawal_number < p_number AND payment_status<>'Completed') THEN RAISE EXCEPTION 'Withdrawal schedule changed'; END IF;
 client_amount:=round(p_net/2,2); company_amount:=round(p_net,2)-client_amount;
 UPDATE public.withdrawal_records SET payment_status='Completed', actual_completion_date=p_actual, gross_profit=round(p_gross,2),net_profit=round(p_net,2),client_share=client_amount,company_share=company_amount,amount_received=round(p_received,2),transaction_reference=coalesce(p_reference,''),notes=coalesce(p_notes,'') WHERE workspace_id=p_workspace AND client_id=p_client AND withdrawal_number=p_number;
 INSERT INTO public.withdrawal_records(workspace_id,client_id,joined_date,withdrawal_number,scheduled_date) VALUES(p_workspace,p_client,anchor_date,p_number+1,public.withdrawal_anniversary(anchor_date,p_number+1));
END; $$;
REVOKE ALL ON FUNCTION public.complete_example_withdrawal(uuid,uuid,date,integer,date,date,numeric,numeric,numeric,text,text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_example_withdrawal(uuid,uuid,date,integer,date,date,numeric,numeric,numeric,text,text) TO service_role;