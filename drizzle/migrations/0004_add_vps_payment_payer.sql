ALTER TABLE public.vps_payments ADD COLUMN who_paid text;
ALTER TABLE public.vps_payments ADD CONSTRAINT vps_payments_who_paid_valid CHECK (who_paid IS NULL OR who_paid IN ('Client', 'Admin'));