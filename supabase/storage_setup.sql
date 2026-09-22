-- ============================================================
-- STEP 1: Create the winner-proofs storage bucket
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('winner-proofs', 'winner-proofs', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- ============================================================
-- STEP 2: Storage RLS policies
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can upload proofs" ON storage.objects;
DROP POLICY IF EXISTS "Public can view proofs" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own proofs" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own proofs" ON storage.objects;

CREATE POLICY "Authenticated users can upload proofs"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'winner-proofs');

CREATE POLICY "Public can view proofs"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'winner-proofs');

CREATE POLICY "Users can update own proofs"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'winner-proofs');

CREATE POLICY "Users can delete own proofs"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'winner-proofs');

-- ============================================================
-- STEP 3: Clear all placeholder proofs (not real URLs)
-- This forces users to re-upload properly
-- ============================================================
UPDATE public.winners
SET proof_image_url = NULL
WHERE proof_image_url IS NOT NULL
  AND proof_image_url NOT LIKE 'http%';

-- ============================================================
-- STEP 4: Verify
-- ============================================================
SELECT id, name, public FROM storage.buckets WHERE id = 'winner-proofs';
SELECT id, verification_status, proof_image_url FROM public.winners;
