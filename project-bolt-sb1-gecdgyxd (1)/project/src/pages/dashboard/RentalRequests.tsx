import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Inbox, CircleCheck, XCircle, Hourglass, MapPin, Wallet, UserRound, MessageSquare } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { fetchLandlordRequests, setRequestStatus } from '@/lib/api';
import type { RentalRequest } from '@/lib/types';
import { formatPKR, timeAgo, placeholderTone } from '@/lib/types';
import { EmptyState, ErrorState, PageLoader } from '@/components/States';
import { notify } from '@/components/Toast';

const STATUS_CONFIG: Record<string, { classes: string; icon: typeof Hourglass }> = {
  pending: { classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', icon: Hourglass },
  accepted: { classes: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200', icon: CircleCheck },
  declined: { classes: 'bg-red-50 text-red-700 ring-1 ring-red-200', icon: XCircle },
};

export default function RentalRequests() {
  const { profile } = useAuth();
  const [requests, setRequests] = useState<RentalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'declined'>('all');

  async function load() {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      setRequests(await fetchLandlordRequests(profile.id));
    } catch {
      setError('We could not load rental requests. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  async function decide(request: RentalRequest, status: 'accepted' | 'declined') {
    const verb = status === 'accepted' ? 'Accept' : 'Decline';
    if (!window.confirm(`${verb} the rental request from ${request.tenant?.full_name ?? 'this tenant'}?`)) return;
    setBusyId(request.id);
    try {
      await setRequestStatus(request.id, status);
      setRequests((list) => list.map((r) => (r.id === request.id ? { ...r, status } : r)));
      notify(status === 'accepted' ? 'Request accepted. The tenant has been added to your Tenants list.' : 'Request declined.');
    } catch {
      notify(`We could not ${verb.toLowerCase()} this request. Please try again.`, 'error');
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <PageLoader label="Loading rental requests…" />;
  if (error) return <ErrorState title="Requests unavailable" message={error} retry={load} />;

  const shown = filter === 'all' ? requests : requests.filter((r) => r.status === filter);
  const counts = {
    all: requests.length,
    pending: requests.filter((r) => r.status === 'pending').length,
    accepted: requests.filter((r) => r.status === 'accepted').length,
    declined: requests.filter((r) => r.status === 'declined').length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Rental requests</h1>
        <p className="mt-1 text-sm text-navy-600">Review incoming requests and respond to tenants.</p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter requests by status">
        {(['all', 'pending', 'accepted', 'declined'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            role="tab"
            aria-selected={filter === f}
            className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize transition ${
              filter === f ? 'bg-teal-600 text-white' : 'bg-white text-navy-600 ring-1 ring-navy-200 hover:bg-navy-50'
            }`}
          >
            {f} ({counts[f]})
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<Inbox size={34} />}
          title={filter === 'all' ? 'No rental requests yet' : `No ${filter} requests`}
          message="When tenants request your properties, they will appear here for you to accept or decline."
        />
      ) : (
        <div className="space-y-4">
          {shown.map((r) => {
            const cfg = STATUS_CONFIG[r.status];
            const StatusIcon = cfg.icon;
            const p = r.properties;
            const tone = placeholderTone(r.property_id);
            return (
              <article key={r.id} className="card p-5">
                <div className="flex flex-col gap-5 lg:flex-row">
                  {/* Property summary */}
                  <div className="flex gap-4 lg:w-1/2">
                    <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg">
                      {p?.property_images?.[0] ? (
                        <img src={p.property_images[0].image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full" style={{ background: `linear-gradient(135deg, ${tone.from}, ${tone.to})` }} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-navy-900">{p?.title ?? 'Property removed'}</h2>
                      {p && (
                        <>
                          <p className="mt-1 flex items-center gap-1.5 text-sm text-navy-600">
                            <MapPin size={13} className="text-teal-600" /> {p.location}, {p.city}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-navy-900">
                            <Wallet size={13} className="text-teal-600" /> {formatPKR(p.monthly_rent)}/mo
                          </p>
                        </>
                      )}
                      {p && <Link to={`/property/${p.id}`} className="mt-1.5 inline-block text-xs font-medium text-teal-700 hover:underline">View listing</Link>}
                    </div>
                  </div>

                  {/* Tenant + actions */}
                  <div className="flex-1 rounded-lg bg-navy-50/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                        <UserRound size={15} className="text-teal-600" /> {r.tenant?.full_name ?? 'Tenant'}
                      </p>
                      <span className={`badge ${cfg.classes}`}>
                        <StatusIcon size={12} /> <span className="capitalize">{r.status}</span>
                      </span>
                    </div>
                    <div className="mt-2 space-y-0.5 text-xs text-navy-600">
                      {r.tenant?.phone && <p>Phone: {r.tenant.phone}</p>}
                      {r.tenant?.email && <p>Email: {r.tenant.email}</p>}
                      <p>Requested {timeAgo(r.request_date)}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {r.status === 'pending' ? (
                        <>
                          <button onClick={() => decide(r, 'accepted')} disabled={busyId === r.id} className="btn-primary px-4 py-2 text-xs">
                            <CircleCheck size={14} /> Accept
                          </button>
                          <button onClick={() => decide(r, 'declined')} disabled={busyId === r.id} className="btn px-4 py-2 text-xs text-red-600 ring-1 ring-red-200 hover:bg-red-50">
                            <XCircle size={14} /> Decline
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-navy-500">
                          {r.status === 'accepted' ? 'Accepted' : 'Declined'} — {timeAgo(r.updated_at)}
                        </span>
                      )}
                      <Link to={`/dashboard/messages/${r.tenant_id}`} className="btn-secondary px-4 py-2 text-xs">
                        <MessageSquare size={14} /> Message
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
