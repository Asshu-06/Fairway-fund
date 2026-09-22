-- ============================================================
-- Create storage bucket for winner proofs
-- Run this in Supabase SQL Editor
-- ============================================================

-- Create the bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('winner-proofs', 'winner-proofs', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Allow authenticated users to upload to winner-proofs
DROP POLICY IF EXISTS "Authenticated users can upload proofs" ON storage.objects;
CREATE POLICY "Authenticated users can upload proofs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'winner-proofs');

-- Allow everyone to view proofs (public bucket)
DROP POLICY IF EXISTS "Public can view proofs" ON storage.objects;
CREATE POLICY "Public can view proofs"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'winner-proofs');

-- Allow users to update their own proofs
DROP POLICY IF EXISTS "Users can update own proofs" ON storage.objects;
CREATE POLICY "Users can update own proofs"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'winner-proofs');

SELECT * FROM storage.buckets WHERE id = 'winner-proofs';
