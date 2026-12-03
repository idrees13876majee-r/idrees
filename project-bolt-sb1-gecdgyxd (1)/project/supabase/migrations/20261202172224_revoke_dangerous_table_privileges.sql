/*
# Remove TRUNCATE, REFERENCES and TRIGGER grants from client roles

1. Purpose
   The Supabase platform grants broad default privileges to client roles on
   new tables. TRUNCATE in particular bypasses Row Level Security and would
   let a signed-in user empty an entire table, so it must not be granted to
   anon or authenticated. REFERENCES and TRIGGER are unused by the app.

2. Security changes
   - Revokes TRUNCATE, REFERENCES and TRIGGER on all six public tables from
     anon and authenticated. Ordinary CRUD grants and RLS are unchanged.
*/

REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.profiles FROM anon, authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.properties FROM anon, authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.property_images FROM anon, authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.saved_properties FROM anon, authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.rental_requests FROM anon, authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.messages FROM anon, authenticated;
