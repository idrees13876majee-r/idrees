import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, UserRound, Phone, Mail, Home, MessageSquare } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { fetchAcceptedTenants } from '@/lib/api';
import type { RentalRequest } from '@/lib/types';
import { formatPKR, timeAgo } from '@/lib/types';
import { EmptyState, ErrorState, PageLoader } from '@/components/States';

export default function Tenants() {
  const { profile } = useAuth();
  const [rows, setRows] = useState<RentalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      setRows(await fetchAcceptedTenants(profile.id));
    } catch {
      setError('We could not load your tenants. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  if (loading) return <PageLoader label="Loading your tenants…" />;
  if (error) return <ErrorState title="Tenants unavailable" message={error} retry={load} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Tenants</h1>
        <p className="mt-1 text-sm text-navy-600">People renting your properties through accepted requests.</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Users size={34} />}
          title="No tenants yet"
          message="When you accept a rental request, that tenant will appear here with their contact details."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {rows.map((r) => (
            <article key={r.id} className="card p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-600 font-semibold text-white">
                  {r.tenant?.full_name?.charAt(0).toUpperCase() || '?'}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-navy-900">{r.tenant?.full_name ?? 'Tenant'}</h2>
                  <p className="text-xs text-navy-500">Tenant since {timeAgo(r.updated_at)}</p>
                  <div className="mt-3 space-y-1 text-sm text-navy-700">
                    {r.tenant?.phone && (
                      <p className="flex items-center gap-2"><Phone size={13} className="text-teal-600" /> {r.tenant.phone}</p>
                    )}
                    {r.tenant?.email && (
                      <p className="flex items-center gap-2 truncate"><Mail size={13} className="text-teal-600" /> {r.tenant.email}</p>
                    )}
                  </div>
                  {r.properties && (
                    <div className="mt-3 flex items-center gap-2 rounded-lg border border-navy-100 bg-mint-50 p-3">
                      <Home size={15} className="shrink-0 text-teal-600" />
                      <div className="min-w-0">
                        <Link to={`/property/${r.properties.id}`} className="block truncate text-sm font-medium text-navy-900 hover:text-teal-700">
                          {r.properties.title}
                        </Link>
                        <p className="text-xs text-navy-500">{formatPKR(r.properties.monthly_rent)}/mo</p>
                      </div>
                    </div>
                  )}
                  <Link to={`/dashboard/messages/${r.tenant_id}`} className="btn-secondary mt-3 w-full py-2 text-xs">
                    <MessageSquare size={14} /> Message Tenant
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
