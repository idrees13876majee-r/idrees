import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartOff, Search } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { fetchSavedProperties, toggleSavedProperty } from '@/lib/api';
import type { SavedRow } from '@/lib/api';
import { PropertyCard } from '@/components/PropertyCard';
import { EmptyState, ErrorState, PageLoader } from '@/components/States';
import { notify } from '@/components/Toast';

export default function SavedHomes() {
  const { profile, session } = useAuth();
  const [rows, setRows] = useState<SavedRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      setRows(await fetchSavedProperties(profile.id));
    } catch {
      setError('We could not load your saved homes. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  async function remove(row: SavedRow) {
    if (!session || !row.properties) return;
    setBusyId(row.id);
    try {
      await toggleSavedProperty(session.user.id, row.property_id, true);
      setRows((r) => r.filter((x) => x.id !== row.id));
      notify('Removed from Saved Homes.', 'info');
    } catch {
      notify('We could not remove this home. Please try again.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <PageLoader label="Loading your saved homes…" />;
  if (error) return <ErrorState title="Saved homes unavailable" message={error} retry={load} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Saved homes</h1>
        <p className="mt-1 text-sm text-navy-600">Properties you have bookmarked while searching.</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<HeartOff size={34} />}
          title="Nothing saved yet"
          message="When you find a home you like, tap Save Property on its page and it will be waiting for you here."
          action={
            <Link to="/find-house" className="btn-primary">
              <Search size={16} /> Find a House
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) =>
            row.properties ? (
              <div key={row.id} className="relative">
                <PropertyCard property={row.properties} />
                <button
                  onClick={() => remove(row)}
                  disabled={busyId === row.id}
                  className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-red-600 shadow hover:bg-red-50"
                  title="Remove from saved homes"
                >
                  <HeartOff size={14} /> Remove
                </button>
              </div>
            ) : null
          )}
        </div>
      )}
    </div>
  );
}
