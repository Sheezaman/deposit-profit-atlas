CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  account text NOT NULL DEFAULT '', whatsapp text NOT NULL DEFAULT '', email text NOT NULL DEFAULT '', broker text NOT NULL DEFAULT '',
  joined date, agreement text NOT NULL DEFAULT 'Pending',
  initial_deposit numeric NOT NULL DEFAULT 0, additional_deposit numeric NOT NULL DEFAULT 0,
  account_status text NOT NULL DEFAULT 'Active', algo_fee_paid text NOT NULL DEFAULT 'No',
  last_payment date, next_vps date, vps_charge numeric NOT NULL DEFAULT 0,
  profit_period text NOT NULL DEFAULT 'Monthly', profit_share_pct numeric NOT NULL DEFAULT 0,
  profit_settlement date, profit_share_amount numeric NOT NULL DEFAULT 0,
  referred_through text NOT NULL DEFAULT '', referral_pct numeric NOT NULL DEFAULT 0, referral_amount numeric NOT NULL DEFAULT 0,
  cancellation date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clients TO authenticated;
GRANT ALL ON public.clients TO service_role;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own clients select" ON public.clients FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own clients insert" ON public.clients FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own clients update" ON public.clients FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own clients delete" ON public.clients FOR DELETE TO authenticated USING (auth.uid() = user_id);