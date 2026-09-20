-- ============================================================
-- FIX: Subscription activation RLS policies
-- Run this in Supabase SQL Editor
-- ============================================================

-- Drop all existing subscription policies first
DROP POLICY IF EXISTS "Users can view own subscription" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can insert own subscription" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can update own subscription" ON public.subscriptions;
DROP POLICY IF EXISTS "Admins can manage all subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Admins can view all subscriptions" ON public.subscriptions;

-- Recreate clean policies
-- 1. Users can SELECT their own subscription
CREATE POLICY "Users can select own subscription" ON public.subscriptions
  FOR SELECT USING (auth.uid() = user_id);

-- 2. Users can INSERT their own subscription
CREATE POLICY "Users can insert own subscription" ON public.subscriptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 3. Users can UPDATE their own subscription
CREATE POLICY "Users can update own subscription" ON public.subscriptions
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Admins can do everything
CREATE POLICY "Admins full access subscriptions" ON public.subscriptions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Also fix charity_contributions insert policy
DROP POLICY IF EXISTS "Users can manage own contributions" ON public.charity_contributions;
DROP POLICY IF EXISTS "Users can view own contributions" ON public.charity_contributions;

CREATE POLICY "Users can select own contributions" ON public.charity_contributions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own contributions" ON public.charity_contributions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own contributions" ON public.charity_contributions
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own contributions" ON public.charity_contributions
  FOR DELETE USING (auth.uid() = user_id);

-- Verify policies
SELECT schemaname, tablename, policyname, cmd
FROM pg_policies
WHERE tablename IN ('subscriptions', 'charity_contributions')
ORDER BY tablename, policyname;
