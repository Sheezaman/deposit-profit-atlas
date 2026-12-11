ALTER TABLE public.deposits ADD COLUMN is_opening_balance boolean NOT NULL DEFAULT false;
INSERT INTO public.deposits(user_id,client_id,deposit_date,amount,kind,is_opening_balance) SELECT user_id,id,current_date,initial_deposit,'Initial',true FROM public.clients WHERE initial_deposit > 0 AND NOT EXISTS(SELECT 1 FROM public.deposits d WHERE d.client_id=clients.id);
INSERT INTO public.deposits(user_id,client_id,deposit_date,amount,kind,is_opening_balance) SELECT user_id,id,current_date,additional_deposit,'Additional',true FROM public.clients WHERE additional_deposit > 0 AND NOT EXISTS(SELECT 1 FROM public.deposits d WHERE d.client_id=clients.id AND d.kind='Additional');
CREATE FUNCTION public.refresh_client_history() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE cid uuid; BEGIN
 cid := CASE WHEN TG_OP='DELETE' THEN OLD.client_id ELSE NEW.client_id END;
 PERFORM id FROM public.clients WHERE id=cid FOR UPDATE;
 IF TG_TABLE_NAME='deposits' THEN
 UPDATE public.clients SET initial_deposit=(SELECT coalesce(sum(amount) FILTER(WHERE kind='Initial'),0) FROM public.deposits WHERE client_id=cid),additional_deposit=(SELECT coalesce(sum(amount) FILTER(WHERE kind='Additional'),0) FROM public.deposits WHERE client_id=cid) WHERE id=cid;
 ELSE
 UPDATE public.clients SET last_payment=(SELECT max(paid_on) FROM public.vps_payments WHERE client_id=cid),next_vps=(SELECT max(coverage_end) FROM public.vps_payments WHERE client_id=cid) WHERE id=cid;
 END IF;
 RETURN NULL;
END $$;
CREATE TRIGGER deposit_history_totals AFTER INSERT OR UPDATE OR DELETE ON public.deposits FOR EACH ROW EXECUTE FUNCTION public.refresh_client_history();
CREATE TRIGGER vps_history_dates AFTER INSERT OR UPDATE OR DELETE ON public.vps_payments FOR EACH ROW EXECUTE FUNCTION public.refresh_client_history();
CREATE FUNCTION public.protect_history_summaries() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.deposits WHERE client_id=NEW.id) THEN
 SELECT coalesce(sum(amount) FILTER(WHERE kind='Initial'),0),coalesce(sum(amount) FILTER(WHERE kind='Additional'),0) INTO NEW.initial_deposit,NEW.additional_deposit FROM public.deposits WHERE client_id=NEW.id;
 END IF;
 IF EXISTS(SELECT 1 FROM public.vps_payments WHERE client_id=NEW.id) THEN
 SELECT max(paid_on),max(coverage_end) INTO NEW.last_payment,NEW.next_vps FROM public.vps_payments WHERE client_id=NEW.id;
 END IF;
 RETURN NEW; END $$;
CREATE TRIGGER protect_client_history BEFORE UPDATE ON public.clients FOR EACH ROW EXECUTE FUNCTION public.protect_history_summaries();
CREATE FUNCTION public.seed_client_deposits() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$ BEGIN
 IF NEW.initial_deposit>0 THEN INSERT INTO public.deposits(user_id,client_id,deposit_date,amount,kind,is_opening_balance) VALUES(NEW.user_id,NEW.id,current_date,NEW.initial_deposit,'Initial',true); END IF;
 IF NEW.additional_deposit>0 THEN INSERT INTO public.deposits(user_id,client_id,deposit_date,amount,kind,is_opening_balance) VALUES(NEW.user_id,NEW.id,current_date,NEW.additional_deposit,'Additional',true); END IF;
 RETURN NULL; END $$;
CREATE TRIGGER seed_client_deposits AFTER INSERT ON public.clients FOR EACH ROW EXECUTE FUNCTION public.seed_client_deposits();
ALTER POLICY "own deposits update" ON public.deposits WITH CHECK ((select auth.uid())=user_id AND client_id IN(SELECT id FROM public.clients WHERE user_id=(select auth.uid())));
ALTER POLICY "own vps payments update" ON public.vps_payments WITH CHECK ((select auth.uid())=user_id AND client_id IN(SELECT id FROM public.clients WHERE user_id=(select auth.uid())));