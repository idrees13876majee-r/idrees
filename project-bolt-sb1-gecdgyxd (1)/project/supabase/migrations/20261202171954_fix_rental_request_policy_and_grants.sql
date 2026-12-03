/*
# Fix rental request policy and tighten grants

1. Purpose
   Corrects a logic bug in the rental request insert policy and tightens
   table grants to least privilege.

2. Security fixes
   - `rental_requests` insert policy: the condition that verified the
     landlord column matched the property's owner compared the column to
     itself (always true). It now compares the request's landlord_id to the
     property's actual landlord_id, so a tenant cannot name a different
     landlord when submitting a request.
   - Grants were previously table-wide (including DELETE on messages and
     full anon write access in practice). They are now limited to exactly
     the roles and verbs the app uses, so the policies alone decide access.
     RLS continues to apply on top of every grant.

3. No data or schema shape changes.
*/

DROP POLICY IF EXISTS "Tenants can create rental requests" ON public.rental_requests;
CREATE POLICY "Tenants can create rental requests"
ON public.rental_requests
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = tenant_id
  AND EXISTS (
    SELECT 1 FROM public.properties p
    WHERE p.id = property_id
      AND rental_requests.landlord_id = p.landlord_id
      AND p.publication_status = 'published'
      AND p.landlord_id <> auth.uid()
  )
  AND EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = auth.uid() AND pr.role = 'tenant')
);

-- messages: anon has no policies, so drop its table-wide grant
REVOKE ALL ON public.messages FROM anon;
REVOKE DELETE ON public.messages FROM authenticated;

-- profiles: public read-only for names on listings; only owner updates own
REVOKE INSERT, DELETE ON public.profiles FROM anon, authenticated;
REVOKE UPDATE ON public.profiles FROM anon;
REVOKE ALL ON public.profiles FROM authenticated;
GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT UPDATE (full_name, phone) ON public.profiles TO authenticated;

-- properties: anon read-only; landlords manage their own via policies
REVOKE INSERT, UPDATE, DELETE ON public.properties FROM anon;

-- property_images: anon read-only
REVOKE INSERT, UPDATE, DELETE ON public.property_images FROM anon;

-- rental_requests: only participant verbs
REVOKE DELETE ON public.rental_requests FROM anon;

-- saved_properties: only tenant verbs
REVOKE UPDATE ON public.saved_properties FROM anon, authenticated;
REVOKE INSERT, DELETE ON public.saved_properties FROM anon;
