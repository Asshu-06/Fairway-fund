-- ============================================================
-- FIX: Add missing RLS INSERT/UPDATE/DELETE policies
-- Run this in Supabase SQL Editor
-- ============================================================

-- 1. Fix subscriptions — allow users to insert/update their own
DROP POLICY IF EXISTS "Users can insert own subscription" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can update own subscription" ON public.subscriptions;
DROP POLICY IF EXISTS "Admins can manage all subscriptions" ON public.subscriptions;

CREATE POLICY "Users can insert own subscription" ON public.subscriptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own subscription" ON public.subscriptions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all subscriptions" ON public.subscriptions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- 2. Fix profiles — allow insert on signup
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- 3. Fix draw_entries — allow users to insert own entries
DROP POLICY IF EXISTS "Users can insert own entries" ON public.draw_entries;
CREATE POLICY "Users can insert own entries" ON public.draw_entries
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 4. Fix winners — allow insert from system/admin
DROP POLICY IF EXISTS "Admins can insert winners" ON public.winners;
CREATE POLICY "Admins can insert winners" ON public.winners
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- ============================================================
-- Create the admin subscription directly (bypass RLS)
-- ============================================================
INSERT INTO public.subscriptions (user_id, plan_type, status, current_period_start, current_period_end)
SELECT 
  id,
  'yearly',
  'active',
  NOW(),
  NOW() + INTERVAL '1 year'
FROM public.profiles
WHERE email = 'admin@gmail.com'
ON CONFLICT (user_id) DO UPDATE SET
  status = 'active',
  plan_type = 'yearly',
  current_period_end = NOW() + INTERVAL '1 year';

-- Confirm admin role
UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@gmail.com';

-- ============================================================
-- Verify
-- ============================================================
SELECT p.email, p.role, s.status, s.plan_type
FROM public.profiles p
LEFT JOIN public.subscriptions s ON s.user_id = p.id
WHERE p.email = 'admin@gmail.com';
