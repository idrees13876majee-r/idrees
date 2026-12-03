import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, PlusSquare, Pencil, Trash2, Eye, EyeOff, MapPin } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { fetchLandlordProperties, deleteProperty, updateProperty } from '@/lib/api';
import type { Property } from '@/lib/types';
import { formatPKR, propertyTypeLabel, timeAgo } from '@/lib/types';
import { HouseArtwork } from '@/components/PropertyCard';
import { EmptyState, ErrorState, PageLoader } from '@/components/States';
import { notify } from '@/components/Toast';

export default function MyProperties() {
  const { profile } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      setProperties(await fetchLandlordProperties(profile.id));
    } catch {
      setError('We could not load your properties. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  async function handleDelete(p: Property) {
    if (!window.confirm(`Delete "${p.title}"? This will also remove its photos and any rental requests for it.`)) return;
    setBusyId(p.id);
    try {
      await deleteProperty(p.id);
      setProperties((list) => list.filter((x) => x.id !== p.id));
      notify('Property deleted.', 'info');
    } catch {
      notify('We could not delete this property. Please try again.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function togglePublish(p: Property) {
    const next = p.publication_status === 'published' ? 'draft' : 'published';
    setBusyId(p.id);
    try {
      await updateProperty(p.id, { publication_status: next });
      setProperties((list) =>
        list.map((x) => (x.id === p.id ? { ...x, publication_status: next } : x))
      );
      notify(next === 'published' ? 'Listing published — it is now visible to tenants.' : 'Listing moved back to draft.');
    } catch {
      notify('We could not update this listing. Please try again.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <PageLoader label="Loading your properties…" />;
  if (error) return <ErrorState title="Properties unavailable" message={error} retry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">My properties</h1>
          <p className="mt-1 text-sm text-navy-600">Manage your listings, photos and availability.</p>
        </div>
        <Link to="/dashboard/properties/add" className="btn-primary">
          <PlusSquare size={16} /> Add Property
        </Link>
      </div>

      {properties.length === 0 ? (
        <EmptyState
          icon={<Building2 size={34} />}
          title="No properties listed yet"
          message="Create your first listing with photos, rent and details — it takes just a few minutes."
          action={
            <Link to="/dashboard/properties/add" className="btn-primary">
              <PlusSquare size={16} /> Add Property
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {properties.map((p) => (
            <article key={p.id} className="card overflow-hidden">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="h-28 w-full shrink-0 overflow-hidden rounded-lg sm:h-20 sm:w-32">
                  {p.property_images?.[0] ? (
                    <img src={p.property_images[0].image_url} alt={p.title} className="h-full w-full object-cover" />
                  ) : (
                    <HouseArtwork seed={p.id} className="h-full w-full" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-navy-900">{p.title}</h2>
                    <span
                      className={`badge ${
                        p.publication_status === 'published'
                          ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200'
                          : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                      }`}
                    >
                      {p.publication_status === 'published' ? 'Published' : 'Draft'}
                    </span>
                    <span
                      className={`badge ${
                        p.availability_status === 'available'
                          ? 'bg-mint-100 text-teal-800 ring-1 ring-teal-200'
                          : 'bg-navy-100 text-navy-700 ring-1 ring-navy-200'
                      }`}
                    >
                      {p.availability_status === 'available' ? 'Available' : 'Rented'}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-navy-600">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={14} className="text-teal-600" /> {p.location}, {p.city}
                    </span>
                    <span className="font-semibold text-navy-900">{formatPKR(p.monthly_rent)}/mo</span>
                    <span className="capitalize">{propertyTypeLabel(p.property_type)}</span>
                    <span>{p.bedrooms} bed · {p.bathrooms} bath</span>
                  </div>
                  <p className="mt-1.5 text-xs text-navy-400">Updated {timeAgo(p.updated_at)}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    onClick={() => togglePublish(p)}
                    disabled={busyId === p.id}
                    className="btn-secondary px-3"
                    title={p.publication_status === 'published' ? 'Unpublish (back to draft)' : 'Publish listing'}
                  >
                    {p.publication_status === 'published' ? <EyeOff size={15} /> : <Eye size={15} />}
                    <span className="sm:hidden">{p.publication_status === 'published' ? 'Unpublish' : 'Publish'}</span>
                  </button>
                  <Link to={`/dashboard/properties/${p.id}/edit`} className="btn-secondary px-3">
                    <Pencil size={15} /> <span className="sm:hidden">Edit</span>
                  </Link>
                  <button
                    onClick={() => handleDelete(p)}
                    disabled={busyId === p.id}
                    className="btn px-3 text-red-600 hover:bg-red-50"
                    title="Delete property"
                  >
                    <Trash2 size={15} /> <span className="sm:hidden">Delete</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
