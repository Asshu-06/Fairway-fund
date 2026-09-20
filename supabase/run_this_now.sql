-- ============================================================
-- RUN THIS ENTIRE FILE IN SUPABASE SQL EDITOR
-- Fixes: missing columns + RLS policies
-- ============================================================

-- STEP 1: Add missing columns to subscriptions
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_subscription_id TEXT,
  ADD COLUMN IF NOT EXISTS amount_paid DECIMAL(10,2) DEFAULT 0;

-- STEP 2: Drop ALL existing subscription RLS policies
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname FROM pg_policies WHERE tablename = 'subscriptions'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.subscriptions', pol.policyname);
  END LOOP;
END $$;

-- STEP 3: Recreate clean subscription policies
CREATE POLICY "sub_select" ON public.subscriptions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "sub_insert" ON public.subscriptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "sub_update" ON public.subscriptions
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "sub_delete" ON public.subscriptions
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "sub_admin" ON public.subscriptions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- STEP 4: Drop ALL existing charity_contributions RLS policies
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname FROM pg_policies WHERE tablename = 'charity_contributions'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.charity_contributions', pol.policyname);
  END LOOP;
END $$;

-- STEP 5: Recreate clean charity_contributions policies
CREATE POLICY "contrib_select" ON public.charity_contributions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "contrib_insert" ON public.charity_contributions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "contrib_update" ON public.charity_contributions
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "contrib_delete" ON public.charity_contributions
  FOR DELETE USING (auth.uid() = user_id);

-- STEP 6: Keep admin subscription active
UPDATE public.subscriptions
SET status = 'active'
WHERE user_id IN (
  SELECT id FROM public.profiles WHERE role = 'admin'
);

-- STEP 7: Verify everything
SELECT
  'COLUMNS' as check_type,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'subscriptions'
  AND column_name IN ('razorpay_order_id','razorpay_payment_id','amount_paid','status')
UNION ALL
SELECT
  'POLICIES' as check_type,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'subscriptions'
ORDER BY check_type, column_name;
