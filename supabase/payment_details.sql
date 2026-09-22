-- ============================================================
-- Payment Details Table — user submits bank/UPI details
-- Run in Supabase SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS public.payment_details (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  winner_id   UUID REFERENCES public.winners(id) ON DELETE CASCADE NOT NULL,
  user_id     UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  message_id  UUID REFERENCES public.winner_messages(id) ON DELETE SET NULL,
  full_name   TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('bank_transfer','upi','paypal')),
  -- Bank Transfer fields
  bank_name       TEXT,
  account_number  TEXT,
  sort_code       TEXT,
  account_name    TEXT,
  -- UPI
  upi_id          TEXT,
  -- PayPal
  paypal_email    TEXT,
  -- Extra notes
  notes           TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_details_winner_id ON public.payment_details(winner_id);
CREATE INDEX IF NOT EXISTS idx_payment_details_user_id   ON public.payment_details(user_id);

ALTER TABLE public.payment_details ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own payment details" ON public.payment_details
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own payment details" ON public.payment_details
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins full access payment details" ON public.payment_details
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

SELECT table_name FROM information_schema.tables
WHERE table_name = 'payment_details';
