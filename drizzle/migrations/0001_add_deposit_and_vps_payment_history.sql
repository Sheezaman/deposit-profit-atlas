CREATE TABLE public.deposits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  deposit_date date NOT NULL,
  amount numeric NOT NULL CHECK (amount >= 0),
  kind text NOT NULL CHECK (kind IN ('Initial','Additional')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX deposits_client_id_idx ON public.deposits (client_id);
CREATE INDEX deposits_user_id_idx ON public.deposits (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.deposits TO authenticated;
GRANT ALL ON public.deposits TO service_role;
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own deposits select" ON public.deposits FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own deposits insert" ON public.deposits FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.clients c WHERE c.id = client_id AND c.user_id = auth.uid()));
CREATE POLICY "own deposits update" ON public.deposits FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own deposits delete" ON public.deposits FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.vps_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  paid_on date NOT NULL,
  amount numeric NOT NULL CHECK (amount >= 0),
  coverage_start date NOT NULL,
  coverage_end date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX vps_payments_client_id_idx ON public.vps_payments (client_id);
CREATE INDEX vps_payments_user_id_idx ON public.vps_payments (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vps_payments TO authenticated;
GRANT ALL ON public.vps_payments TO service_role;
ALTER TABLE public.vps_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own vps payments select" ON public.vps_payments FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own vps payments insert" ON public.vps_payments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.clients c WHERE c.id = client_id AND c.user_id = auth.uid()));
CREATE POLICY "own vps payments update" ON public.vps_payments FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own vps payments delete" ON public.vps_payments FOR DELETE TO authenticated USING (auth.uid() = user_id);