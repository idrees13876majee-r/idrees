/*
# Property image storage bucket

1. Purpose
   Creates the `property-images` storage bucket for landlord photo uploads.

2. Storage setup
   - Public bucket `property-images` (public read so visitors can see
     listing photos without signing in).
   - 5 MB per-file size limit.
   - Allowed types: jpg, jpeg, png, webp.

3. Security (storage policies)
   - Anyone can view the images.
   - Only signed-in landlords can upload, and only into a folder named after
     their own user id, which keeps every landlord's files separate.
   - Landlords can remove or replace only files inside their own folder.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('property-images', 'property-images', true, 5242880, ARRAY['image/jpeg','image/jpg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg','image/jpg','image/png','image/webp'];

DROP POLICY IF EXISTS "Anyone can view property images" ON storage.objects;
CREATE POLICY "Anyone can view property images" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'property-images');

DROP POLICY IF EXISTS "Landlords can upload own images" ON storage.objects;
CREATE POLICY "Landlords can upload own images" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'property-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Landlords can manage own images" ON storage.objects;
CREATE POLICY "Landlords can manage own images" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'property-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'property-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Landlords can delete own images" ON storage.objects;
CREATE POLICY "Landlords can delete own images" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'property-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
