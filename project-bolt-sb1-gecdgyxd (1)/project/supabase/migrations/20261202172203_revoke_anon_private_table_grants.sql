/*
# Revoke leftover anon grants on tenant-private tables

1. Purpose
   Completes the least-privilege grant cleanup: anonymous (signed-out)
   visitors must have no table-level access to tenant-owned data.

2. Security changes
   - Removes anon SELECT/INSERT/UPDATE/DELETE grants on `rental_requests`
     and `saved_properties`. Row Level Security already prevented any rows
     from being returned; this removes the unused privilege entirely.
   - No effect on authenticated users or on public listing reads.
*/

REVOKE ALL ON public.rental_requests FROM anon;
REVOKE ALL ON public.saved_properties FROM anon;
