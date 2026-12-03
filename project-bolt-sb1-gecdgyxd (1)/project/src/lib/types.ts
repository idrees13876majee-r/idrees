export type Role = 'tenant' | 'landlord';
export type AvailabilityStatus = 'available' | 'rented';
export type PublicationStatus = 'draft' | 'published';
export type PropertyType = 'house' | 'apartment' | 'flat' | 'upper-portion' | 'lower-portion' | 'room';
export type FurnishingStatus = 'furnished' | 'semi-furnished' | 'unfurnished';
export type RequestStatus = 'pending' | 'accepted' | 'declined';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: Role;
  created_at: string;
  updated_at: string;
}

export interface Property {
  id: string;
  landlord_id: string;
  title: string;
  location: string;
  city: string;
  monthly_rent: number;
  property_type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  covered_area: string | null;
  parking: string | null;
  furnishing_status: FurnishingStatus;
  deposit: number;
  description: string;
  availability_status: AvailabilityStatus;
  publication_status: PublicationStatus;
  created_at: string;
  updated_at: string;
  property_images?: { id: string; image_url: string }[];
  profiles?: Pick<Profile, 'id' | 'full_name' | 'phone' | 'email'>;
}

export interface PropertyImage {
  id: string;
  property_id: string;
  image_url: string;
  created_at: string;
}

export interface SavedProperty {
  id: string;
  tenant_id: string;
  property_id: string;
  created_at: string;
  properties?: Property;
}

export interface RentalRequest {
  id: string;
  tenant_id: string;
  landlord_id: string;
  property_id: string;
  status: RequestStatus;
  request_date: string;
  updated_at: string;
  properties?: Property;
  tenant?: Pick<Profile, 'id' | 'full_name' | 'phone' | 'email'>;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  property_id: string | null;
  message_content: string;
  created_at: string;
  read_status: boolean;
}

export const PAKISTAN_CITIES = [
  'Sahiwal',
  'Lahore',
  'Gujranwala',
  'Islamabad',
  'Faisalabad',
  'Karachi',
  'Multan',
  'Rawalpindi',
  'Peshawar',
  'Quetta',
] as const;

export const PROPERTY_TYPES: { value: PropertyType; label: string }[] = [
  { value: 'house', label: 'House' },
  { value: 'apartment', label: 'Apartment' },
  { value: 'flat', label: 'Flat' },
  { value: 'upper-portion', label: 'Upper Portion' },
  { value: 'lower-portion', label: 'Lower Portion' },
  { value: 'room', label: 'Single Room' },
];

export const FURNISHING_OPTIONS: { value: FurnishingStatus; label: string }[] = [
  { value: 'unfurnished', label: 'Unfurnished' },
  { value: 'semi-furnished', label: 'Semi-furnished' },
  { value: 'furnished', label: 'Furnished' },
];

export function formatPKR(amount: number): string {
  return 'Rs ' + new Intl.NumberFormat('en-PK').format(Math.round(amount));
}

export function propertyTypeLabel(value: string): string {
  return PROPERTY_TYPES.find((t) => t.value === value)?.label ?? value;
}

export function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days > 1 ? 's' : ''} ago`;
  return new Date(iso).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Stable, decorative house illustration used when a listing has no photo. */
export function placeholderTone(seed: string): { from: string; to: string; accent: string } {
  const tones = [
    { from: '#dcebe3', to: '#b9d8c9', accent: '#1a836b' },
    { from: '#e3ecf4', to: '#c0d5e7', accent: '#2d4a6e' },
    { from: '#f0ece1', to: '#ddd2b8', accent: '#8a6d3b' },
    { from: '#e9e6f1', to: '#cdc6e0', accent: '#5b4d8a' },
    { from: '#f4e6e2', to: '#e0c4bc', accent: '#9c5a48' },
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  return tones[Math.abs(hash) % tones.length];
}
