/*
# Trim remaining over-broad grants to match app usage

1. Purpose
   Final least-privilege pass: remove the write verbs no policy supports.

2. Security changes
   - `property_images`: authenticated keeps INSERT and DELETE only (SELECT
     stays for anon and authenticated); UPDATE removed (never used).
   - `rental_requests`: authenticated keeps SELECT, INSERT, UPDATE; DELETE
     removed because the "withdraw request" feature was dropped from the
     UI, and no delete policy would allow it anyway.
   - RLS remains the primary gate on every table.
*/

REVOKE UPDATE ON public.property_images FROM authenticated;
REVOKE DELETE ON public.rental_requests FROM authenticated;
