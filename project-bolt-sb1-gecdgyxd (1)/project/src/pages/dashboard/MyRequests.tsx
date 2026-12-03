import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Clock, MapPin, Wallet, CircleCheck, XCircle, Hourglass } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { fetchTenantRequests } from '@/lib/api';
import type { RentalRequest } from '@/lib/types';
import { formatPKR, timeAgo, placeholderTone } from '@/lib/types';
import { EmptyState, ErrorState, PageLoader } from '@/components/States';

const STATUS_CONFIG: Record<string, { label: string; classes: string; icon: typeof Hourglass }> = {
  pending: { label: 'Pending', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', icon: Hourglass },
  accepted: { label: 'Accepted', classes: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200', icon: CircleCheck },
  declined: { label: 'Declined', classes: 'bg-red-50 text-red-700 ring-1 ring-red-200', icon: XCircle },
};

function RequestImage({ request }: { request: RentalRequest }) {
  const p = request.properties;
  const first = p?.property_images?.[0]?.image_url;
  if (first) return <img src={first} alt="" className="h-full w-full object-cover" />;
  const tone = placeholderTone(request.property_id);
  return (
    <div className="h-full w-full" style={{ background: `linear-gradient(135deg, ${tone.from}, ${tone.to})` }} />
  );
}

export default function MyRequests() {
  const { profile } = useAuth();
  const [requests, setRequests] = useState<RentalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      setRequests(await fetchTenantRequests(profile.id));
    } catch {
      setError('We could not load your rental requests. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  if (loading) return <PageLoader label="Loading your requests…" />;
  if (error) return <ErrorState title="Requests unavailable" message={error} retry={load} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">My rental requests</h1>
        <p className="mt-1 text-sm text-navy-600">Track the requests you have sent to landlords.</p>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={<FileText size={34} />}
          title="No rental requests yet"
          message="Find a home you love and send a rental request — its status will appear here."
          action={
            <Link to="/find-house" className="btn-primary">
              Browse Homes
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => {
            const cfg = STATUS_CONFIG[r.status];
            const StatusIcon = cfg.icon;
            const p = r.properties;
            return (
              <article key={r.id} className="card overflow-hidden">
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="h-24 w-full shrink-0 overflow-hidden rounded-lg sm:h-20 sm:w-28">
                    <RequestImage request={r} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-navy-900">{p?.title ?? 'Property'}</h2>
                      <span className={`badge ${cfg.classes}`}>
                        <StatusIcon size={12} /> {cfg.label}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-navy-600">
                      {p && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={14} className="text-teal-600" /> {p.location}, {p.city}
                        </span>
                      )}
                      {p && (
                        <span className="inline-flex items-center gap-1.5">
                          <Wallet size={14} className="text-teal-600" /> {formatPKR(p.monthly_rent)}/mo
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={14} className="text-teal-600" /> Sent {timeAgo(r.request_date)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-navy-500">
                      {r.status === 'pending' && 'The landlord is reviewing your request. You will see the outcome here.'}
                      {r.status === 'accepted' && 'Great news — the landlord accepted your request. Contact details are available in Messages.'}
                      {r.status === 'declined' && 'The landlord declined this request. Keep browsing — more homes are listed regularly.'}
                    </p>
                  </div>
                  {p && (
                    <Link to={`/property/${p.id}`} className="btn-secondary shrink-0">
                      View Property
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
