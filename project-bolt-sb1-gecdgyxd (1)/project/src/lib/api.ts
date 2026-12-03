import { supabase, PROPERTY_IMAGES_BUCKET } from './supabase';
import type { Message, Profile, Property, RentalRequest, Role } from './types';

export interface PropertyFilters {
  city?: string;
  minRent?: number;
  maxRent?: number;
  propertyType?: string;
  bedrooms?: number;
  availableOnly?: boolean;
  sort?: 'rent-asc' | 'rent-desc' | 'newest';
  query?: string;
}

export interface PropertyInput {
  title: string;
  location: string;
  city: string;
  monthly_rent: number;
  property_type: string;
  bedrooms: number;
  bathrooms: number;
  covered_area: string | null;
  parking: string | null;
  furnishing_status: string;
  deposit: number;
  description: string;
  availability_status: string;
  publication_status: 'draft' | 'published';
}

function propertyQuery() {
  return supabase
    .from('properties')
    .select(
      `*, property_images (id, image_url),
       profiles:landlord_id (id, full_name, phone, email)`
    );
}

export async function fetchPublishedProperties(filters: PropertyFilters = {}): Promise<Property[]> {
  let q = propertyQuery().eq('publication_status', 'published');

  if (filters.city) q = q.eq('city', filters.city);
  if (filters.propertyType) q = q.eq('property_type', filters.propertyType);
  if (filters.minRent) q = q.gte('monthly_rent', filters.minRent);
  if (filters.maxRent) q = q.lte('monthly_rent', filters.maxRent);
  if (filters.bedrooms) q = q.gte('bedrooms', filters.bedrooms);
  if (filters.availableOnly) q = q.eq('availability_status', 'available');
  if (filters.query) q = q.or(`title.ilike.%${filters.query}%,location.ilike.%${filters.query}%,city.ilike.%${filters.query}%`);

  if (filters.sort === 'rent-asc') q = q.order('monthly_rent', { ascending: true });
  else if (filters.sort === 'rent-desc') q = q.order('monthly_rent', { ascending: false });
  else q = q.order('created_at', { ascending: false });

  const { data, error } = await q.limit(60);
  if (error) throw error;
  return (data ?? []) as Property[];
}

export async function fetchPropertyById(id: string): Promise<Property | null> {
  const { data, error } = await propertyQuery().eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Property) ?? null;
}

export async function fetchLandlordProperties(landlordId: string): Promise<Property[]> {
  const { data, error } = await propertyQuery()
    .eq('landlord_id', landlordId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Property[];
}

export async function createProperty(input: PropertyInput): Promise<Property> {
  const { data, error } = await supabase.from('properties').insert(input).select().single();
  if (error) throw error;
  return data as Property;
}

export async function updateProperty(id: string, input: Partial<PropertyInput>): Promise<void> {
  const { error } = await supabase.from('properties').update(input).eq('id', id);
  if (error) throw error;
}

export async function deleteProperty(id: string): Promise<void> {
  const { data: imgs } = await supabase.from('property_images').select('image_url').eq('property_id', id);
  const { error } = await supabase.from('properties').delete().eq('id', id);
  if (error) throw error;
  // best-effort storage cleanup of now-orphaned files
  if (imgs && imgs.length) {
    const paths = imgs
      .map((r) => {
        const marker = '/property-images/';
        const idx = r.image_url.indexOf(marker);
        return idx >= 0 ? r.image_url.slice(idx + marker.length) : null;
      })
      .filter((p): p is string => !!p);
    if (paths.length) await supabase.storage.from(PROPERTY_IMAGES_BUCKET).remove(paths);
  }
}

export async function addPropertyImages(propertyId: string, urls: string[]): Promise<void> {
  if (!urls.length) return;
  const { error } = await supabase
    .from('property_images')
    .insert(urls.map((image_url) => ({ property_id: propertyId, image_url })));
  if (error) throw error;
}

export async function deletePropertyImage(imageId: string, imageUrl: string): Promise<void> {
  const { error } = await supabase.from('property_images').delete().eq('id', imageId);
  if (error) throw error;
  const marker = '/property-images/';
  const idx = imageUrl.indexOf(marker);
  if (idx >= 0) {
    await supabase.storage.from(PROPERTY_IMAGES_BUCKET).remove([imageUrl.slice(idx + marker.length)]);
  }
}

export async function uploadPropertyImages(
  landlordId: string,
  propertyId: string,
  files: File[]
): Promise<string[]> {
  const urls: string[] = [];
  for (const file of files) {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
    const path = `${landlordId}/${propertyId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from(PROPERTY_IMAGES_BUCKET).upload(path, file, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: false,
    });
    if (error) throw error;
    const { data: pub } = supabase.storage.from(PROPERTY_IMAGES_BUCKET).getPublicUrl(path);
    urls.push(pub.publicUrl);
  }
  return urls;
}

export async function toggleSavedProperty(tenantId: string, propertyId: string, isSaved: boolean): Promise<void> {
  if (isSaved) {
    const { error } = await supabase
      .from('saved_properties')
      .delete()
      .eq('tenant_id', tenantId)
      .eq('property_id', propertyId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('saved_properties').insert({ tenant_id: tenantId, property_id: propertyId });
    if (error) throw error;
  }
}

export async function fetchSavedProperties(tenantId: string): Promise<SavedRow[]> {
  const { data, error } = await supabase
    .from('saved_properties')
    .select(
      `id, tenant_id, property_id, created_at,
       properties (*, property_images (id, image_url))`
    )
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as SavedRow[];
}

export type SavedRow = {
  id: string;
  tenant_id: string;
  property_id: string;
  created_at: string;
  properties: Property | null;
};

export async function fetchSavedPropertyIds(tenantId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('saved_properties')
    .select('property_id')
    .eq('tenant_id', tenantId);
  if (error) throw error;
  return (data ?? []).map((r) => r.property_id as string);
}

export async function createRentalRequest(property: Property, tenantId: string): Promise<void> {
  const { error } = await supabase.from('rental_requests').insert({
    tenant_id: tenantId,
    landlord_id: property.landlord_id,
    property_id: property.id,
  });
  if (error) throw error;
}

export async function fetchTenantRequests(tenantId: string): Promise<RentalRequest[]> {
  const { data, error } = await supabase
    .from('rental_requests')
    .select(
      `*, properties (*, property_images (id, image_url))`
    )
    .eq('tenant_id', tenantId)
    .order('request_date', { ascending: false });
  if (error) throw error;
  return (data ?? []) as RentalRequest[];
}

export async function fetchLandlordRequests(landlordId: string): Promise<RentalRequest[]> {
  const { data, error } = await supabase
    .from('rental_requests')
    .select(
      `*, properties (*, property_images (id, image_url)),
       tenant:tenant_id (id, full_name, phone, email)`
    )
    .eq('landlord_id', landlordId)
    .order('request_date', { ascending: false });
  if (error) throw error;
  return (data ?? []) as RentalRequest[];
}

export async function setRequestStatus(requestId: string, status: 'accepted' | 'declined'): Promise<void> {
  const { error } = await supabase.from('rental_requests').update({ status }).eq('id', requestId);
  if (error) throw error;
}

export async function fetchAcceptedTenants(landlordId: string): Promise<RentalRequest[]> {
  const { data, error } = await supabase
    .from('rental_requests')
    .select(
      `*, properties (*, property_images (id, image_url)),
       tenant:tenant_id (id, full_name, phone, email)`
    )
    .eq('landlord_id', landlordId)
    .eq('status', 'accepted')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as RentalRequest[];
}

export interface ConversationSummary {
  partner: Pick<Profile, 'id' | 'full_name' | 'role'>;
  lastMessage: Message;
  unreadCount: number;
}

export async function fetchConversations(userId: string): Promise<ConversationSummary[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as Message[];
  const byPartner = new Map<string, { last: Message; unread: number }>();
  for (const m of rows) {
    const partnerId = m.sender_id === userId ? m.receiver_id : m.sender_id;
    const entry = byPartner.get(partnerId);
    if (entry) {
      if (!entry.last || new Date(m.created_at) > new Date(entry.last.created_at)) entry.last = m;
    } else {
      byPartner.set(partnerId, { last: m, unread: 0 });
    }
    if (m.receiver_id === userId && !m.read_status) {
      const e = byPartner.get(partnerId)!;
      e.unread += 1;
    }
  }
  const partnerIds = [...byPartner.keys()];
  if (!partnerIds.length) return [];
  const { data: partners } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .in('id', partnerIds);
  const summaries: ConversationSummary[] = [];
  for (const p of (partners ?? []) as ConversationSummary['partner'][]) {
    const entry = byPartner.get(p.id);
    if (entry) summaries.push({ partner: p, lastMessage: entry.last, unreadCount: entry.unread });
  }
  summaries.sort((a, b) => new Date(b.lastMessage.created_at).getTime() - new Date(a.lastMessage.created_at).getTime());
  return summaries;
}

export async function fetchThread(userId: string, partnerId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .or(
      `and(sender_id.eq.${userId},receiver_id.eq.${partnerId}),and(sender_id.eq.${partnerId},receiver_id.eq.${userId})`
    )
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Message[];
}

export async function sendMessage(
  senderId: string,
  receiverId: string,
  content: string,
  propertyId: string | null
): Promise<void> {
  const { error } = await supabase.from('messages').insert({
    sender_id: senderId,
    receiver_id: receiverId,
    property_id: propertyId,
    message_content: content,
  });
  if (error) throw error;
}

export async function markThreadRead(userId: string, partnerId: string): Promise<void> {
  await supabase
    .from('messages')
    .update({ read_status: true })
    .eq('receiver_id', userId)
    .eq('sender_id', partnerId)
    .eq('read_status', false);
}

export async function fetchProfile(id: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Profile) ?? null;
}

export async function updateProfile(id: string, values: { full_name: string; phone: string }): Promise<void> {
  const { error } = await supabase.from('profiles').update(values).eq('id', id);
  if (error) throw error;
}

export async function fetchLandlordStats(landlordId: string) {
  const { data: props, error } = await supabase
    .from('properties')
    .select('id, availability_status, monthly_rent, publication_status')
    .eq('landlord_id', landlordId);
  if (error) throw error;
  const rows = props ?? [];
  const active = rows.filter((r) => r.publication_status === 'published');
  const rented = rows.filter((r) => r.availability_status === 'rented');
  const { count: pending } = await supabase
    .from('rental_requests')
    .select('id', { count: 'exact', head: true })
    .eq('landlord_id', landlordId)
    .eq('status', 'pending');
  const { count: accepted } = await supabase
    .from('rental_requests')
    .select('id', { count: 'exact', head: true })
    .eq('landlord_id', landlordId)
    .eq('status', 'accepted');
  const monthlyIncome = rented.reduce((sum, r) => sum + Number(r.monthly_rent), 0);
  return {
    totalProperties: rows.length,
    activeProperties: active.length,
    pendingRequests: pending ?? 0,
    tenants: accepted ?? 0,
    monthlyIncome,
  };
}

export type { Role };
