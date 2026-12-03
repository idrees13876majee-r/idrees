import { Building2, Bath, BedDouble, Ruler, Car } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Property } from '@/lib/types';
import { formatPKR, propertyTypeLabel, placeholderTone } from '@/lib/types';

export function HouseArtwork({ seed, className = '' }: { seed: string; className?: string }) {
  const tone = placeholderTone(seed);
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${tone.from}, ${tone.to})` }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" className="h-3/5 w-3/5" fill="none">
        <path d="M18 62 60 26l42 36" stroke={tone.accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="30" y="60" width="60" height="40" rx="3" stroke={tone.accent} strokeWidth="5" />
        <rect x="52" y="74" width="16" height="26" rx="2" stroke={tone.accent} strokeWidth="5" />
        <circle cx="88" cy="30" r="7" stroke={tone.accent} strokeWidth="4" />
      </svg>
    </div>
  );
}

export function PropertyImage({ property, className = '' }: { property: Property; className?: string }) {
  const first = property.property_images?.[0]?.image_url;
  if (!first) return <HouseArtwork seed={property.id} className={className} />;
  return (
    <img
      src={first}
      alt={property.title}
      loading="lazy"
      className={`object-cover ${className}`}
      onError={(e) => {
        (e.target as HTMLImageElement).style.display = 'none';
      }}
    />
  );
}

const availabilityBadge = (p: Property) =>
  p.availability_status === 'available' ? (
    <span className="badge bg-teal-50 text-teal-700 ring-1 ring-teal-200">Available</span>
  ) : (
    <span className="badge bg-navy-100 text-navy-700 ring-1 ring-navy-200">Rented</span>
  );

export function PropertyCard({ property }: { property: Property }) {
  return (
    <article className="card group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className="relative h-48 w-full overflow-hidden">
        <PropertyImage property={property} className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]" />
        <div className="absolute left-3 top-3">{availabilityBadge(property)}</div>
        <div className="absolute bottom-3 left-3 rounded-lg bg-navy-950/85 px-3 py-1.5 text-sm font-semibold text-white backdrop-blur-sm">
          {formatPKR(property.monthly_rent)}
          <span className="font-normal text-navy-200">/mo</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-base font-semibold text-navy-900">{property.title}</h3>
        <p className="mt-0.5 text-sm text-navy-500">
          {property.location}, {property.city}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-navy-600">
          <span className="inline-flex items-center gap-1">
            <BedDouble size={14} className="text-teal-600" /> {property.bedrooms} Bed
          </span>
          <span className="inline-flex items-center gap-1">
            <Bath size={14} className="text-teal-600" /> {property.bathrooms} Bath
          </span>
          <span className="inline-flex items-center gap-1 capitalize">
            <Building2 size={14} className="text-teal-600" /> {propertyTypeLabel(property.property_type)}
          </span>
        </div>
        <Link
          to={`/property/${property.id}`}
          className="btn-secondary mt-4 w-full group-hover:border-teal-600 group-hover:text-teal-700"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}

export function PropertyFacts({ property }: { property: Property }) {
  const facts = [
    { icon: BedDouble, label: 'Bedrooms', value: String(property.bedrooms) },
    { icon: Bath, label: 'Bathrooms', value: String(property.bathrooms) },
    { icon: Ruler, label: 'Covered area', value: property.covered_area || '—' },
    { icon: Car, label: 'Parking', value: property.parking || '—' },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {facts.map((f) => (
        <div key={f.label} className="rounded-lg border border-navy-100 bg-mint-50 p-3">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-navy-500">
            <f.icon size={14} className="text-teal-600" /> {f.label}
          </dt>
          <dd className="mt-1 text-sm font-semibold text-navy-900">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
