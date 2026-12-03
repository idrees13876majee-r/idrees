import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Save, Send, ImagePlus, Trash2, Star, Loader2,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import {
  fetchPropertyById, createProperty, updateProperty,
  uploadPropertyImages, addPropertyImages, deletePropertyImage,
} from '@/lib/api';
import type { Property } from '@/lib/types';
import { PAKISTAN_CITIES, PROPERTY_TYPES, FURNISHING_OPTIONS, formatPKR } from '@/lib/types';
import { supabase, PROPERTY_IMAGES_BUCKET } from '@/lib/supabase';
import { ErrorState, PageLoader } from '@/components/States';
import { notify } from '@/components/Toast';

interface FormState {
  title: string;
  city: string;
  location: string;
  monthly_rent: string;
  property_type: string;
  bedrooms: string;
  bathrooms: string;
  covered_area: string;
  parking: string;
  furnishing_status: string;
  deposit: string;
  description: string;
  availability_status: string;
}

const EMPTY: FormState = {
  title: '',
  city: '',
  location: '',
  monthly_rent: '',
  property_type: 'house',
  bedrooms: '2',
  bathrooms: '1',
  covered_area: '',
  parking: '',
  furnishing_status: 'unfurnished',
  deposit: '',
  description: '',
  availability_status: 'available',
};

const MAX_FILE_MB = 5;

export default function PropertyForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const { profile } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormState>(EMPTY);
  const [existingImages, setExistingImages] = useState<Property['property_images']>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'draft' | 'publish' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || !profile) return;
    let alive = true;
    fetchPropertyById(id!)
      .then((p) => {
        if (!alive) return;
        if (!p) {
          setLoadError('This property could not be found.');
          return;
        }
        if (p.landlord_id !== profile.id) {
          setLoadError('You can only edit your own listings.');
          return;
        }
        setForm({
          title: p.title,
          city: p.city,
          location: p.location,
          monthly_rent: String(p.monthly_rent),
          property_type: p.property_type,
          bedrooms: String(p.bedrooms),
          bathrooms: String(p.bathrooms),
          covered_area: p.covered_area ?? '',
          parking: p.parking ?? '',
          furnishing_status: p.furnishing_status,
          deposit: p.deposit ? String(p.deposit) : '',
          description: p.description,
          availability_status: p.availability_status,
        });
        setExistingImages(p.property_images ?? []);
      })
      .catch(() => alive && setLoadError('We could not load this property.'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id, isEdit, profile]);

  function set<K extends keyof FormState>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate(): string | null {
    if (form.title.trim().length < 5) return 'Please give your property a descriptive title (at least 5 characters).';
    if (!form.city) return 'Please choose a city.';
    if (form.location.trim().length < 3) return 'Please enter the area or neighbourhood.';
    const rent = Number(form.monthly_rent);
    if (!rent || rent < 1000) return 'Please enter a monthly rent of at least Rs 1,000.';
    if (form.description.trim().length < 20) return 'Please write a description of at least 20 characters.';
    const deposit = Number(form.deposit || 0);
    if (deposit < 0) return 'Deposit cannot be negative.';
    return null;
  }

  async function handleFilesChosen(list: FileList | null) {
    if (!list) return;
    const valid: File[] = [];
    for (const f of Array.from(list)) {
      const okType = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(f.type);
      if (!okType) {
        notify(`${f.name}: only JPG, PNG or WebP images are allowed.`, 'error');
        continue;
      }
      if (f.size > MAX_FILE_MB * 1024 * 1024) {
        notify(`${f.name}: images must be under ${MAX_FILE_MB} MB.`, 'error');
        continue;
      }
      valid.push(f);
    }
    setPendingFiles((prev) => [...prev, ...valid].slice(0, 10));
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function save(mode: 'draft' | 'publish') {
    const problem = validate();
    if (problem) {
      setError(problem);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!profile) return;
    setError(null);
    setBusy(mode);
    try {
      const payload = {
        title: form.title.trim(),
        city: form.city,
        location: form.location.trim(),
        monthly_rent: Number(form.monthly_rent),
        property_type: form.property_type,
        bedrooms: Number(form.bedrooms || 1),
        bathrooms: Number(form.bathrooms || 1),
        covered_area: form.covered_area.trim() || null,
        parking: form.parking.trim() || null,
        furnishing_status: form.furnishing_status,
        deposit: Number(form.deposit || 0),
        description: form.description.trim(),
        availability_status: form.availability_status,
        publication_status: mode === 'publish' ? ('published' as const) : ('draft' as const),
      };

      let propertyId = id!;
      if (isEdit) {
        await updateProperty(propertyId, payload);
      } else {
        const created = await createProperty(payload);
        propertyId = created.id;
      }

      if (pendingFiles.length) {
        const urls = await uploadPropertyImages(profile.id, propertyId, pendingFiles);
        await addPropertyImages(propertyId, urls);
      }

      notify(
        mode === 'publish'
          ? 'Listing published — tenants can now discover it.'
          : 'Draft saved. Publish it when you are ready.'
      );
      navigate('/dashboard/properties');
    } catch (err) {
      const msg = err instanceof Error && err.message.includes('row-level security')
        ? 'Your account does not have permission to publish. Please make sure you are signed in as a landlord.'
        : 'We could not save this property. Please check your connection and try again.';
      setError(msg);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setBusy(null);
    }
  }

  if (loading) return <PageLoader label="Loading property…" />;
  if (loadError) {
    return (
      <div className="py-10">
        <ErrorState title="Cannot open property" message={loadError} retry={() => navigate('/dashboard/properties')} />
      </div>
    );
  }

  const totalImages = (existingImages?.length ?? 0) + pendingFiles.length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link to="/dashboard/properties" className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-teal-700">
          <ArrowLeft size={15} /> Back to My Properties
        </Link>
        <h1 className="mt-3 text-2xl font-semibold">{isEdit ? 'Edit property' : 'Add a new property'}</h1>
        <p className="mt-1 text-sm text-navy-600">
          {isEdit ? 'Update listing details, photos and availability.' : 'Fill in the details below — you can save a draft or publish straight away.'}
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          save('publish');
        }}
      >
        <section className="card space-y-4 p-6">
          <h2 className="text-lg font-semibold">Basic details</h2>
          <div>
            <label htmlFor="pf-title" className="label">Property title</label>
            <input
              id="pf-title"
              className="input"
              placeholder="e.g. Spacious 3-bed house in Model Town"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              maxLength={120}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-city" className="label">City</label>
              <select id="pf-city" className="input" value={form.city} onChange={(e) => set('city', e.target.value)} required>
                <option value="">Choose a city</option>
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pf-area" className="label">Area / neighbourhood</label>
              <input
                id="pf-area"
                className="input"
                placeholder="e.g. DHA Phase 5, Gulberg III"
                value={form.location}
                onChange={(e) => set('location', e.target.value)}
                required
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-type" className="label">Property type</label>
              <select id="pf-type" className="input" value={form.property_type} onChange={(e) => set('property_type', e.target.value)}>
                {PROPERTY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pf-furnish" className="label">Furnishing</label>
              <select id="pf-furnish" className="input" value={form.furnishing_status} onChange={(e) => set('furnishing_status', e.target.value)}>
                {FURNISHING_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="pf-beds" className="label">Bedrooms</label>
              <input id="pf-beds" type="number" min={0} max={20} className="input" value={form.bedrooms} onChange={(e) => set('bedrooms', e.target.value)} />
            </div>
            <div>
              <label htmlFor="pf-baths" className="label">Bathrooms</label>
              <input id="pf-baths" type="number" min={0} max={20} className="input" value={form.bathrooms} onChange={(e) => set('bathrooms', e.target.value)} />
            </div>
            <div>
              <label htmlFor="pf-area2" className="label">Covered area</label>
              <input id="pf-area2" className="input" placeholder="e.g. 5 marla / 1800 sq ft" value={form.covered_area} onChange={(e) => set('covered_area', e.target.value)} />
            </div>
            <div>
              <label htmlFor="pf-parking" className="label">Parking</label>
              <input id="pf-parking" className="input" placeholder="e.g. Car porch for 1" value={form.parking} onChange={(e) => set('parking', e.target.value)} />
            </div>
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="text-lg font-semibold">Rent and costs <span className="text-sm font-normal text-navy-500">(Pakistani Rupees)</span></h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pf-rent" className="label">Monthly rent (PKR)</label>
              <input id="pf-rent" type="number" min={1000} step={500} className="input" placeholder="e.g. 65000" value={form.monthly_rent} onChange={(e) => set('monthly_rent', e.target.value)} required />
            </div>
            <div>
              <label htmlFor="pf-deposit" className="label">Security deposit (PKR)</label>
              <input id="pf-deposit" type="number" min={0} step={500} className="input" placeholder="e.g. 130000" value={form.deposit} onChange={(e) => set('deposit', e.target.value)} />
              {Number(form.deposit) > 0 && (
                <p className="mt-1.5 text-xs text-navy-500">Equal to {formatPKR(Number(form.deposit))}</p>
              )}
            </div>
            <div>
              <label htmlFor="pf-avail" className="label">Availability</label>
              <select id="pf-avail" className="input" value={form.availability_status} onChange={(e) => set('availability_status', e.target.value)}>
                <option value="available">Available now</option>
                <option value="rented">Rented</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="pf-desc" className="label">Property description</label>
            <textarea
              id="pf-desc"
              className="input min-h-32"
              placeholder="Describe the layout, condition, nearby landmarks, utility arrangement, and anything a tenant should know…"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              maxLength={4000}
              required
            />
            <p className="mt-1.5 text-xs text-navy-500">{form.description.trim().length} characters (minimum 20)</p>
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="text-lg font-semibold">Photographs</h2>
          <p className="text-sm text-navy-500">
            Add up to 10 photos. JPG, PNG or WebP, up to {MAX_FILE_MB} MB each. The first photo is used as the cover.
          </p>

          {existingImages && existingImages.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {existingImages.map((img, i) => (
                <li key={img.id} className="group relative h-24 overflow-hidden rounded-lg border border-navy-100">
                  <img src={img.image_url} alt="" className="h-full w-full object-cover" />
                  {i === 0 && (
                    <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-navy-950/70 px-2 py-0.5 text-[10px] font-medium text-white">
                      <Star size={10} /> Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deletePropertyImage(img.id, img.image_url);
                        setExistingImages((imgs) => (imgs ?? []).filter((x) => x.id !== img.id));
                        notify('Photo removed.', 'info');
                      } catch {
                        notify('Could not remove this photo.', 'error');
                      }
                    }}
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-red-600 opacity-0 shadow transition group-hover:opacity-100"
                    aria-label="Remove photo"
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {pendingFiles.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {pendingFiles.map((f, i) => (
                <li key={`${f.name}-${i}`} className="group relative h-24 overflow-hidden rounded-lg border border-teal-300">
                  <img src={URL.createObjectURL(f)} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPendingFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-red-600 shadow"
                    aria-label="Remove selected photo"
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => handleFilesChosen(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={totalImages >= 10}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-navy-200 py-8 text-navy-500 transition hover:border-teal-400 hover:bg-mint-50 hover:text-teal-700"
          >
            <ImagePlus size={24} />
            <span className="text-sm font-medium">
              {totalImages >= 10 ? 'Photo limit reached (10)' : 'Click to choose photos'}
            </span>
          </button>
        </section>

        <div className="flex flex-col gap-3 pb-4 sm:flex-row">
          <button
            type="button"
            onClick={() => save('draft')}
            disabled={busy !== null}
            className="btn-secondary flex-1 py-3"
          >
            {busy === 'draft' ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save Draft
          </button>
          <button type="submit" disabled={busy !== null} className="btn-primary flex-1 py-3">
            {busy === 'publish' ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Publish Listing
          </button>
        </div>
      </form>
    </div>
  );
}
