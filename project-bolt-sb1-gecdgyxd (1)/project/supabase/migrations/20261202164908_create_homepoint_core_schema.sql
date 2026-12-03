/*
# HomePoint core schema

1. Purpose
   Creates the complete database structure for HomePoint, a house rental
   management platform for Pakistan: user profiles, rental properties,
   property images, saved homes, rental requests and messages.

2. New Tables
   - `profiles`: one row per user (tenant or landlord) with full name,
     email, phone and role. Linked to the Supabase auth user.
   - `properties`: rental listings owned by landlords, with city, location,
     monthly rent in PKR, property type, bedrooms, bathrooms, covered area,
     parking, furnishing, deposit, description, availability (available /
     rented) and publication status (draft / published).
   - `property_images`: photo URLs attached to a property.
   - `saved_properties`: a tenant's bookmarked properties (one per
     tenant + property pair).
   - `rental_requests`: a tenant's request to rent a property, with status
     pending / accepted / declined.
   - `messages`: direct messages between a tenant and a landlord, optionally
     tied to a property, with a read flag.

3. Automatic behaviour
   - A trigger creates a `profiles` row automatically when a user signs up,
     copying name, phone and role from the signup metadata.
   - Triggers keep `updated_at` current on profiles and properties.

4. Security (Row Level Security)
   - RLS is ENABLED on every table.
   - Anyone (including visitors not signed in) can view PUBLISHED property
     listings and their images; landlords additionally see their own drafts.
   - Only landlords can create properties, and only for themselves; they can
     update/delete only their own listings.
   - Users can read any profile (needed to show landlord names on listings)
     but can update only their own profile.
   - Tenants manage only their own saved properties and rental requests.
     Rental requests can only target published properties the requester does
     not own; only the receiving landlord can accept or decline.
   - Messages are visible only to their sender and receiver; only the
     receiver can mark a message as read.

5. Grants
   - Public listing tables granted to anon + authenticated for reading;
     write verbs granted only to authenticated, limited to what the app uses.
*/

-- ============ PROFILES ============
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'tenant' CHECK (role IN ('tenant','landlord')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============ PROPERTIES ============
CREATE TABLE IF NOT EXISTS public.properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  location text NOT NULL,
  city text NOT NULL,
  monthly_rent numeric(12,2) NOT NULL CHECK (monthly_rent >= 0),
  property_type text NOT NULL CHECK (property_type IN ('house','apartment','flat','upper-portion','lower-portion','room')),
  bedrooms integer NOT NULL DEFAULT 1 CHECK (bedrooms BETWEEN 0 AND 20),
  bathrooms integer NOT NULL DEFAULT 1 CHECK (bathrooms BETWEEN 0 AND 20),
  covered_area text,
  parking text,
  furnishing_status text NOT NULL DEFAULT 'unfurnished' CHECK (furnishing_status IN ('furnished','semi-furnished','unfurnished')),
  deposit numeric(12,2) NOT NULL DEFAULT 0 CHECK (deposit >= 0),
  description text NOT NULL DEFAULT '',
  availability_status text NOT NULL DEFAULT 'available' CHECK (availability_status IN ('available','rented')),
  publication_status text NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft','published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.property_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.saved_properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, property_id)
);

CREATE TABLE IF NOT EXISTS public.rental_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  landlord_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined')),
  request_date timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, property_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id uuid REFERENCES public.properties(id) ON DELETE SET NULL,
  message_content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_status boolean NOT NULL DEFAULT false
);

-- ============ INDEXES ============
CREATE INDEX IF NOT EXISTS idx_properties_city ON public.properties (city);
CREATE INDEX IF NOT EXISTS idx_properties_publication ON public.properties (publication_status);
CREATE INDEX IF NOT EXISTS idx_properties_rent ON public.properties (monthly_rent);
CREATE INDEX IF NOT EXISTS idx_properties_landlord ON public.properties (landlord_id);
CREATE INDEX IF NOT EXISTS idx_property_images_property ON public.property_images (property_id);
CREATE INDEX IF NOT EXISTS idx_saved_tenant ON public.saved_properties (tenant_id);
CREATE INDEX IF NOT EXISTS idx_requests_property ON public.rental_requests (property_id);
CREATE INDEX IF NOT EXISTS idx_requests_landlord ON public.rental_requests (landlord_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages (sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON public.messages (receiver_id);

-- ============ FUNCTIONS + TRIGGERS ============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS properties_set_updated_at ON public.properties;
CREATE TRIGGER properties_set_updated_at BEFORE UPDATE ON public.properties
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'tenant')
  );
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ ROW LEVEL SECURITY ============
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- profiles: readable by anyone signed in (landlord names on listings),
-- updatable only by the owner.
DROP POLICY IF EXISTS "Profiles are readable" ON public.profiles;
CREATE POLICY "Profiles are readable" ON public.profiles
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- properties
DROP POLICY IF EXISTS "Anyone can view published properties" ON public.properties;
CREATE POLICY "Anyone can view published properties" ON public.properties
FOR SELECT TO anon, authenticated USING (publication_status = 'published');

DROP POLICY IF EXISTS "Landlords can view own properties" ON public.properties;
CREATE POLICY "Landlords can view own properties" ON public.properties
FOR SELECT TO authenticated USING (auth.uid() = landlord_id);

DROP POLICY IF EXISTS "Landlords can create own properties" ON public.properties;
CREATE POLICY "Landlords can create own properties" ON public.properties
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = landlord_id AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'landlord'));

DROP POLICY IF EXISTS "Landlords can update own properties" ON public.properties;
CREATE POLICY "Landlords can update own properties" ON public.properties
FOR UPDATE TO authenticated USING (auth.uid() = landlord_id) WITH CHECK (auth.uid() = landlord_id);

DROP POLICY IF EXISTS "Landlords can delete own properties" ON public.properties;
CREATE POLICY "Landlords can delete own properties" ON public.properties
FOR DELETE TO authenticated USING (auth.uid() = landlord_id);

-- property_images
DROP POLICY IF EXISTS "Anyone can view property images" ON public.property_images;
CREATE POLICY "Anyone can view property images" ON public.property_images
FOR SELECT TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.properties p
    WHERE p.id = property_images.property_id
      AND (p.publication_status = 'published' OR p.landlord_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "Landlords can add images to own properties" ON public.property_images;
CREATE POLICY "Landlords can add images to own properties" ON public.property_images
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.landlord_id = auth.uid()));

DROP POLICY IF EXISTS "Landlords can delete images of own properties" ON public.property_images;
CREATE POLICY "Landlords can delete images of own properties" ON public.property_images
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.landlord_id = auth.uid()));

-- saved_properties
DROP POLICY IF EXISTS "Tenants can view own saved properties" ON public.saved_properties;
CREATE POLICY "Tenants can view own saved properties" ON public.saved_properties
FOR SELECT TO authenticated USING (auth.uid() = tenant_id);

DROP POLICY IF EXISTS "Tenants can save properties" ON public.saved_properties;
CREATE POLICY "Tenants can save properties" ON public.saved_properties
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = tenant_id AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'tenant'));

DROP POLICY IF EXISTS "Tenants can remove own saved properties" ON public.saved_properties;
CREATE POLICY "Tenants can remove own saved properties" ON public.saved_properties
FOR DELETE TO authenticated USING (auth.uid() = tenant_id);

-- rental_requests
DROP POLICY IF EXISTS "Participants can view rental requests" ON public.rental_requests;
CREATE POLICY "Participants can view rental requests" ON public.rental_requests
FOR SELECT TO authenticated USING (auth.uid() = tenant_id OR auth.uid() = landlord_id);

DROP POLICY IF EXISTS "Tenants can create rental requests" ON public.rental_requests;
CREATE POLICY "Tenants can create rental requests" ON public.rental_requests
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = tenant_id
  AND EXISTS (
    SELECT 1 FROM public.properties p
    WHERE p.id = property_id
      AND p.landlord_id = landlord_id
      AND p.publication_status = 'published'
      AND p.landlord_id <> auth.uid()
  )
  AND EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = auth.uid() AND pr.role = 'tenant')
);

DROP POLICY IF EXISTS "Landlords can decide rental requests" ON public.rental_requests;
CREATE POLICY "Landlords can decide rental requests" ON public.rental_requests
FOR UPDATE TO authenticated
USING (auth.uid() = landlord_id)
WITH CHECK (auth.uid() = landlord_id);

DROP POLICY IF EXISTS "Tenants can withdraw rental requests" ON public.rental_requests;
CREATE POLICY "Tenants can withdraw rental requests" ON public.rental_requests
FOR DELETE TO authenticated USING (auth.uid() = tenant_id AND status = 'pending');

-- messages
DROP POLICY IF EXISTS "Participants can view messages" ON public.messages;
CREATE POLICY "Participants can view messages" ON public.messages
FOR SELECT TO authenticated USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

DROP POLICY IF EXISTS "Users can send messages" ON public.messages;
CREATE POLICY "Users can send messages" ON public.messages
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = sender_id AND receiver_id <> sender_id);

DROP POLICY IF EXISTS "Receivers can mark messages read" ON public.messages;
CREATE POLICY "Receivers can mark messages read" ON public.messages
FOR UPDATE TO authenticated USING (auth.uid() = receiver_id) WITH CHECK (auth.uid() = receiver_id);

-- ============ GRANTS ============
GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT UPDATE (full_name, phone) ON public.profiles TO authenticated;

GRANT SELECT ON public.properties TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.properties TO authenticated;

GRANT SELECT, INSERT, DELETE ON public.property_images TO authenticated;
GRANT SELECT ON public.property_images TO anon;

GRANT SELECT, INSERT, DELETE ON public.saved_properties TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rental_requests TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.messages TO authenticated;
