import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BedDouble, Bath, Ruler, Car, MapPin, Heart, HeartOff, Send,
  MessageSquare, Building2, CalendarDays, Wallet, ChevronLeft, ChevronRight, UserRound, Phone, Mail, CircleCheck,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import {
  fetchPropertyById, fetchSavedPropertyIds, toggleSavedProperty,
  createRentalRequest, fetchTenantRequests, sendMessage,
} from '@/lib/api';
import type { Property, RentalRequest } from '@/lib/types';
import { formatPKR, propertyTypeLabel, placeholderTone } from '@/lib/types';
import { PageLoader, ErrorState } from '@/components/States';
import { notify } from '@/components/Toast';

function Gallery({ property }: { property: Property }) {
  const images = property.property_images ?? [];
  const [index, setIndex] = useState(0);
  const tone = placeholderTone(property.id);

  if (images.length === 0) {
    return (
      <div
        className="flex h-72 w-full items-center justify-center rounded-2xl sm:h-96"
        style={{ background: `linear-gradient(135deg, ${tone.from}, ${tone.to})` }}
      >
        <svg viewBox="0 0 120 120" className="h-32 w-32 opacity-60" fill="none" aria-hidden="true">
          <path d="M18 62 60 26l42 36" stroke={tone.accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="30" y="60" width="60" height="40" rx="3" stroke={tone.accent} strokeWidth="5" />
          <rect x="52" y="74" width="16" height="26" rx="2" stroke={tone.accent} strokeWidth="5" />
        </svg>
      </div>
    );
  }

  const prev = () => setIndex((i) => (i - 1 + images.length) % images.length);
  const next = () => setIndex((i) => (i + 1) % images.length);

  return (
    <div>
      <div className="relative h-72 overflow-hidden rounded-2xl sm:h-96">
        <img src={images[index].image_url} alt={`${property.title} — photo ${index + 1}`} className="h-full w-full object-cover" />
        {images.length > 1 && (
          <>
            <button onClick={prev} aria-label="Previous photo" className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-navy-800 shadow hover:bg-white">
              <ChevronLeft size={20} />
            </button>
            <button onClick={next} aria-label="Next photo" className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-navy-800 shadow hover:bg-white">
              <ChevronRight size={20} />
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-navy-950/70 px-3 py-1 text-xs font-medium text-white">
              {index + 1} / {images.length}
            </span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={img.id}
              onClick={() => setIndex(i)}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${i === index ? 'border-teal-600' : 'border-transparent opacity-70 hover:opacity-100'}`}
              aria-label={`View photo ${i + 1}`}
            >
              <img src={img.image_url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PropertyDetails() {
  const { id } = useParams<{ id: string }>();
  const { session, profile } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [requests, setRequests] = useState<RentalRequest[]>([]);
  const [requestBusy, setRequestBusy] = useState(false);
  const [showContact, setShowContact] = useState(false);

  const isTenant = profile?.role === 'tenant';
  const isOwner = profile && property && profile.id === property.landlord_id;

  useEffect(() => {
    if (!id) return;
    let alive = true;
    setLoading(true);
    fetchPropertyById(id)
      .then((p) => {
        if (!alive) return;
        setProperty(p);
        setError(p ? null : 'This property could not be found. It may have been removed by its landlord.');
      })
      .catch(() => alive && setError('We could not load this property. Please try again.'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (!isTenant || !session) return;
    fetchSavedPropertyIds(session.user.id).then((ids) => {
      if (id && alive(ids, id)) setSaved(true);
    }).catch(() => undefined);
    function alive(ids: string[], currentId: string) {
      return ids.includes(currentId);
    }
    fetchTenantRequests(session.user.id).then((r) => setRequests(r)).catch(() => undefined);
  }, [isTenant, session, id]);

  const existingRequest = useMemo(
    () => requests.find((r) => r.property_id === id),
    [requests, id]
  );

  async function handleToggleSave() {
    if (!session) {
      notify('Please log in as a tenant to save homes.', 'info');
      navigate('/login');
      return;
    }
    if (!isTenant) {
      notify('Only tenant accounts can save homes.', 'info');
      return;
    }
    setSaveBusy(true);
    try {
      await toggleSavedProperty(session.user.id, id!, saved);
      setSaved(!saved);
      notify(saved ? 'Removed from Saved Homes.' : 'Saved to your Saved Homes.');
    } catch {
      notify('We could not update your saved homes. Please try again.', 'error');
    } finally {
      setSaveBusy(false);
    }
  }

  async function handleRequestToRent() {
    if (!session) {
      notify('Please log in as a tenant to request this home.', 'info');
      navigate('/login');
      return;
    }
    if (!isTenant) {
      notify('Only tenant accounts can send rental requests.', 'info');
      return;
    }
    if (existingRequest) return;
    setRequestBusy(true);
    try {
      await createRentalRequest(property!, session.user.id);
      notify('Rental request sent. The landlord will review it shortly.');
      const r = await fetchTenantRequests(session.user.id);
      setRequests(r);
    } catch {
      notify('We could not send your request. Please try again.', 'error');
    } finally {
      setRequestBusy(false);
    }
  }

  async function handleContact() {
    if (!session) {
      notify('Please log in to message the landlord.', 'info');
      navigate('/login');
      return;
    }
    if (profile?.id === property?.landlord_id) return;
    if (!profile) return;
    setShowContact(true);
  }

  const [contactMessage, setContactMessage] = useState('Hello, I am interested in this property. Is it still available?');
  async function submitContact(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !profile || !property) return;
    try {
      await sendMessage(profile.id, property.landlord_id, contactMessage.trim(), property.id);
      setShowContact(false);
      notify('Message sent to the landlord.');
    } catch {
      notify('Your message could not be sent. Please try again.', 'error');
    }
  }

  if (loading) return <PageLoader label="Loading property…" />;
  if (error || !property) {
    return (
      <div className="container-hp py-16">
        <ErrorState title="Property not available" message={error ?? 'Not found'} retry={() => navigate('/find-house')} />
      </div>
    );
  }

  const available = property.availability_status === 'available';

  return (
    <div className="bg-navy-50/50 pb-16">
      <div className="container-hp pt-6">
        <Link to="/find-house" className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-teal-700">
          <ChevronLeft size={16} /> Back to search results
        </Link>
      </div>

      <div className="container-hp mt-4 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <Gallery property={property} />

          <div className="card mt-6 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold sm:text-3xl">{property.title}</h1>
                <p className="mt-2 flex items-center gap-1.5 text-navy-600">
                  <MapPin size={16} className="text-teal-600" /> {property.location}, {property.city}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-3xl font-semibold text-teal-700">{formatPKR(property.monthly_rent)}</p>
                <p className="text-sm text-navy-500">per month</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {available ? (
                <span className="badge bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                  <CircleCheck size={13} /> Available now
                </span>
              ) : (
                <span className="badge bg-navy-100 text-navy-700 ring-1 ring-navy-200">Currently rented</span>
              )}
              <span className="badge bg-navy-50 text-navy-700 ring-1 ring-navy-200 capitalize">
                {propertyTypeLabel(property.property_type)}
              </span>
              <span className="badge bg-navy-50 text-navy-700 ring-1 ring-navy-200 capitalize">
                {property.furnishing_status}
              </span>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: BedDouble, label: 'Bedrooms', value: property.bedrooms },
                { icon: Bath, label: 'Bathrooms', value: property.bathrooms },
                { icon: Ruler, label: 'Covered area', value: property.covered_area || '—' },
                { icon: Car, label: 'Parking', value: property.parking || '—' },
              ].map((f) => (
                <div key={f.label} className="rounded-lg border border-navy-100 bg-mint-50 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-navy-500">
                    <f.icon size={14} className="text-teal-600" /> {f.label}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-navy-900">{f.value}</p>
                </div>
              ))}
            </div>

            <h2 className="mt-8 text-lg font-semibold">About this home</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-navy-700">
              {property.description || 'The landlord has not added a description for this property yet.'}
            </p>

            <h2 className="mt-8 text-lg font-semibold">Costs</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between border-b border-navy-100 pb-2">
                <dt className="flex items-center gap-2 text-navy-600"><Wallet size={15} className="text-teal-600" /> Monthly rent</dt>
                <dd className="font-semibold text-navy-900">{formatPKR(property.monthly_rent)}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-navy-100 pb-2">
                <dt className="flex items-center gap-2 text-navy-600"><CalendarDays size={15} className="text-teal-600" /> Security deposit</dt>
                <dd className="font-semibold text-navy-900">{property.deposit ? formatPKR(property.deposit) : '—'}</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            {isOwner ? (
              <p className="text-sm text-navy-600">
                This is your listing. Manage it from <Link to="/dashboard/properties" className="font-semibold text-teal-700 hover:underline">My Properties</Link>.
              </p>
            ) : (
              <div className="space-y-3">
                <button
                  onClick={handleRequestToRent}
                  disabled={requestBusy || !!existingRequest || !available}
                  className="btn-primary w-full py-3"
                >
                  {requestBusy ? 'Sending…' : existingRequest ? 'Request already sent' : available ? 'Request to Rent' : 'Not available'}
                </button>
                {existingRequest && (
                  <p className="text-center text-xs font-medium text-teal-700">
                    Status: <span className="capitalize">{existingRequest.status}</span> — track it in{' '}
                    <Link to="/dashboard/requests" className="underline">My Requests</Link>
                  </p>
                )}
                <button onClick={handleContact} className="btn-outline w-full py-3">
                  <MessageSquare size={16} /> Contact Landlord
                </button>
                <button onClick={handleToggleSave} disabled={saveBusy} className="btn-secondary w-full py-3">
                  {saved ? <><HeartOff size={16} /> Remove from Saved</> : <><Heart size={16} /> Save Property</>}
                </button>
              </div>
            )}
          </div>

          <div className="card p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <UserRound size={16} className="text-teal-600" /> Listed by
            </h3>
            <p className="mt-3 font-medium text-navy-900">{property.profiles?.full_name || 'HomePoint landlord'}</p>
            <p className="mt-0.5 text-xs text-navy-500">Registered landlord</p>
            {profile?.id === property.landlord_id || showContact ? (
              <div className="mt-3 space-y-1.5 border-t border-navy-100 pt-3 text-sm text-navy-700">
                {property.profiles?.phone && (
                  <p className="flex items-center gap-2"><Phone size={14} className="text-teal-600" /> {property.profiles.phone}</p>
                )}
                <p className="flex items-center gap-2"><Mail size={14} className="text-teal-600" /> {property.profiles?.email}</p>
              </div>
            ) : (
              <p className="mt-3 border-t border-navy-100 pt-3 text-xs text-navy-500">
                Contact details are shared once you get in touch.
              </p>
            )}
          </div>

          <div className="card bg-mint-50 p-5">
            <h3 className="text-sm font-semibold text-navy-900">Renting safely</h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-navy-600">
              <li>• Always visit the property in person before paying anything.</li>
              <li>• Deposits are agreed directly with the landlord — never transfer money to strangers.</li>
              <li>• Keep your agreement details recorded in your HomePoint messages.</li>
            </ul>
          </div>
        </aside>
      </div>

      {showContact && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Contact landlord">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setShowContact(false)} />
          <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold">Message the landlord</h3>
                <p className="mt-0.5 text-sm text-navy-500">About: {property.title}</p>
              </div>
              <button onClick={() => setShowContact(false)} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-50" aria-label="Close">
                ✕
              </button>
            </div>
            <form onSubmit={submitContact} className="mt-4 space-y-4">
              <div>
                <label htmlFor="contact-msg" className="label">Your message</label>
                <textarea
                  id="contact-msg"
                  className="input min-h-28"
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  required
                  maxLength={2000}
                />
              </div>
              <button type="submit" className="btn-primary w-full">
                <Send size={15} /> Send Message
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
