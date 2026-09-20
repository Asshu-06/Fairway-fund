-- ============================================================
-- SCHEMA UPDATE: Add Razorpay fields, fix subscription flow
-- Run this in Supabase SQL Editor
-- ============================================================

-- 1. Add Razorpay columns to subscriptions
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_subscription_id TEXT;

-- 2. Change default status to 'inactive' (requires payment to activate)
ALTER TABLE public.subscriptions
  ALTER COLUMN status SET DEFAULT 'inactive';

-- 3. Add amount_paid column for record keeping
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS amount_paid DECIMAL(10,2) DEFAULT 0;

-- 4. Keep admin subscription active (already set)
UPDATE public.subscriptions
SET status = 'active'
WHERE user_id IN (
  SELECT id FROM public.profiles WHERE role = 'admin'
);

-- 5. Verify
SELECT p.email, p.role, s.status, s.plan_type, s.razorpay_payment_id
FROM public.profiles p
LEFT JOIN public.subscriptions s ON s.user_id = p.id
ORDER BY p.created_at DESC
LIMIT 10;
