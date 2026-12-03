import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Heart, FileText, MessageSquare, Users, Wallet,
  PlusSquare, Search, ArrowRight, Clock,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import {
  fetchLandlordStats, fetchPublishedProperties, fetchSavedProperties,
  fetchTenantRequests, fetchConversations,
} from '@/lib/api';
import type { Property } from '@/lib/types';
import { formatPKR, timeAgo } from '@/lib/types';
import { PropertyCard } from '@/components/PropertyCard';
import { useNavigate } from 'react-router-dom';
import { ErrorState } from '@/components/States';

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  accepted: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200',
  declined: 'bg-red-50 text-red-700 ring-1 ring-red-200',
};

function StatCard({ icon: Icon, label, value, to }: { icon: typeof Building2; label: string; value: string | number; to: string }) {
  return (
    <Link to={to} className="card group flex items-center gap-4 p-5 transition hover:shadow-card-hover">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
        <Icon size={20} />
      </div>
      <div>
        <p className="text-sm text-navy-500">{label}</p>
        <p className="text-xl font-semibold text-navy-900">{value}</p>
      </div>
      <ArrowRight size={16} className="ml-auto text-navy-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
    </Link>
  );
}

export default function Overview() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const isLandlord = profile?.role === 'landlord';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof fetchLandlordStats>> | null>(null);
  const [myListings, setMyListings] = useState<Property[]>([]);
  const [recommended, setRecommended] = useState<Property[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [recentRequests, setRecentRequests] = useState<{ id: string; status: string; date: string; title: string }[]>([]);
  const [unread, setUnread] = useState(0);
  const [searchCity, setSearchCity] = useState('');
  const [searchBudget, setSearchBudget] = useState('');

  useEffect(() => {
    if (!profile) return;
    let alive = true;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        if (isLandlord) {
          const [s, props] = await Promise.all([
            fetchLandlordStats(profile.id),
            fetchPublishedProperties({ sort: 'newest' }),
          ]);
          if (!alive) return;
          setStats(s);
          setMyListings(props.filter((p) => p.landlord_id === profile.id).slice(0, 3));
        } else {
          const [props, saved, requests, convs] = await Promise.all([
            fetchPublishedProperties({ availableOnly: true, sort: 'newest' }),
            fetchSavedProperties(profile.id).catch(() => []),
            fetchTenantRequests(profile.id).catch(() => []),
            fetchConversations(profile.id).catch(() => []),
          ]);
          if (!alive) return;
          setRecommended(props.slice(0, 3));
          setSavedCount(saved.length);
          setRecentRequests(
            requests.slice(0, 4).map((r) => ({
              id: r.id,
              status: r.status,
              date: r.request_date,
              title: r.properties?.title ?? 'Property',
            }))
          );
          setUnread(convs.reduce((sum, c) => sum + c.unreadCount, 0));
        }
      } catch {
        if (alive) setError('We could not load your dashboard right now. Please try again.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [profile, isLandlord]);

  if (!profile) return null;

  if (loading) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card h-24 animate-pulse bg-navy-100/40" />
        ))}
      </div>
    );
  }

  if (error) {
    return <ErrorState title="Dashboard unavailable" message={error} retry={() => window.location.reload()} />;
  }

  const firstName = profile.full_name.split(' ')[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Welcome back, {firstName}</h1>
          <p className="mt-1 text-sm text-navy-600">
            {isLandlord
              ? 'Here is how your properties and requests are doing.'
              : 'Here is the latest on your home search.'}
          </p>
        </div>
        {isLandlord ? (
          <Link to="/dashboard/properties/add" className="btn-primary">
            <PlusSquare size={16} /> Add Property
          </Link>
        ) : (
          <Link to="/find-house" className="btn-primary">
            <Search size={16} /> Find a House
          </Link>
        )}
      </div>

      {isLandlord && stats ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Building2} label="Total properties" value={stats.totalProperties} to="/dashboard/properties" />
            <StatCard icon={Clock} label="Pending requests" value={stats.pendingRequests} to="/dashboard/incoming-requests" />
            <StatCard icon={Users} label="Current tenants" value={stats.tenants} to="/dashboard/tenants" />
            <StatCard icon={Wallet} label="Monthly rental income" value={formatPKR(stats.monthlyIncome)} to="/dashboard/tenants" />
          </div>

          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Your latest listings</h2>
              <Link to="/dashboard/properties" className="text-sm font-semibold text-teal-700 hover:underline">
                View all
              </Link>
            </div>
            {myListings.length === 0 ? (
              <div className="card flex flex-col items-center p-8 text-center">
                <Building2 size={30} className="text-navy-300" />
                <h3 className="mt-3 font-semibold text-navy-900">No properties yet</h3>
                <p className="mt-1 max-w-sm text-sm text-navy-500">
                  Publish your first property and it will appear here with requests and tenant details.
                </p>
                <Link to="/dashboard/properties/add" className="btn-primary mt-5">
                  <PlusSquare size={16} /> Add Property
                </Link>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {myListings.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            )}
          </section>
        </>
      ) : !isLandlord ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={Heart} label="Saved homes" value={savedCount} to="/dashboard/saved" />
            <StatCard icon={FileText} label="Rental requests" value={recentRequests.length} to="/dashboard/requests" />
            <StatCard icon={MessageSquare} label="Unread messages" value={unread} to="/dashboard/messages" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-6">
              <h2 className="text-lg font-semibold">Quick search</h2>
              <p className="mt-1 text-sm text-navy-500">Jump straight into a search.</p>
              <form
                className="mt-4 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const params = new URLSearchParams();
                  if (searchCity) params.set('city', searchCity);
                  if (searchBudget) params.set('budget', `0-${searchBudget}`);
                  navigate(`/find-house?${params.toString()}`);
                }}
              >
                <div>
                  <label htmlFor="ov-city" className="label">City</label>
                  <select id="ov-city" className="input" value={searchCity} onChange={(e) => setSearchCity(e.target.value)}>
                    <option value="">All cities</option>
                    {['Sahiwal', 'Lahore', 'Gujranwala', 'Islamabad', 'Faisalabad', 'Karachi', 'Multan', 'Rawalpindi', 'Peshawar', 'Quetta'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ov-budget" className="label">Max monthly budget (PKR)</label>
                  <input
                    id="ov-budget"
                    type="number"
                    min={0}
                    step={1000}
                    className="input"
                    placeholder="e.g. 60000"
                    value={searchBudget}
                    onChange={(e) => setSearchBudget(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn-primary w-full">
                  <Search size={16} /> Search Homes
                </button>
              </form>
            </section>

            <section className="card p-6">
              <h2 className="text-lg font-semibold">Recent rental activity</h2>
              {recentRequests.length === 0 ? (
                <div className="mt-4 rounded-lg border border-dashed border-navy-200 p-6 text-center">
                  <FileText size={26} className="mx-auto text-navy-300" />
                  <p className="mt-2 text-sm text-navy-500">
                    No rental requests yet. When you request a home, its status will show up here.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 space-y-3">
                  {recentRequests.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 rounded-lg border border-navy-100 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-navy-900">{r.title}</p>
                        <p className="text-xs text-navy-500">{timeAgo(r.date)}</p>
                      </div>
                      <span className={`badge capitalize ${STATUS_STYLE[r.status]}`}>{r.status}</span>
                    </li>
                  ))}
                </ul>
              )}
              <Link to="/dashboard/requests" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:underline">
                View all requests <ArrowRight size={14} />
              </Link>
            </section>
          </div>

          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recommended for you</h2>
              <Link to="/find-house" className="text-sm font-semibold text-teal-700 hover:underline">
                Browse all homes
              </Link>
            </div>
            {recommended.length === 0 ? (
              <div className="card p-8 text-center text-sm text-navy-500">
                No available homes right now — please check back soon.
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {recommended.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
