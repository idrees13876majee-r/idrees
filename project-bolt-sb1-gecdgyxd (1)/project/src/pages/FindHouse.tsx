import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { fetchPublishedProperties } from '@/lib/api';
import type { Property } from '@/lib/types';
import { PAKISTAN_CITIES, PROPERTY_TYPES } from '@/lib/types';
import { PropertyCard } from '@/components/PropertyCard';
import { EmptyState, ErrorState, PageLoader } from '@/components/States';

const BUDGET_OPTIONS = [
  { value: '', label: 'Any budget' },
  { value: '15000-30000', label: 'Rs 15,000 – 30,000' },
  { value: '30000-60000', label: 'Rs 30,000 – 60,000' },
  { value: '60000-100000', label: 'Rs 60,000 – 100,000' },
  { value: '100000-200000', label: 'Rs 100,000 – 200,000' },
  { value: '200000-0', label: 'Rs 200,000+' },
];

export default function FindHouse() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const city = searchParams.get('city') ?? '';
  const type = searchParams.get('type') ?? '';
  const budget = searchParams.get('budget') ?? '';
  const beds = searchParams.get('beds') ?? '';
  const availableOnly = searchParams.get('available') === '1';
  const sort = searchParams.get('sort') ?? 'newest';
  const query = searchParams.get('q') ?? '';

  const [searchInput, setSearchInput] = useState(query);
  useEffect(() => setSearchInput(query), [query]);

  const filters = useMemo(
    () => ({
      city: city || undefined,
      propertyType: type || undefined,
      minRent: budget ? Number(budget.split('-')[0]) : undefined,
      maxRent: budget ? Number(budget.split('-')[1]) || undefined : undefined,
      bedrooms: beds ? Number(beds) : undefined,
      availableOnly,
      sort: (sort as 'rent-asc' | 'rent-desc' | 'newest') || 'newest',
      query: query || undefined,
    }),
    [city, type, budget, beds, availableOnly, sort, query]
  );

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    fetchPublishedProperties(filters)
      .then((rows) => alive && setProperties(rows))
      .catch(() => alive && setError('We could not load listings right now. Please check your connection and try again.'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [filters]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  }

  const activeFilterCount = [city, type, budget, beds, query].filter(Boolean).length + (availableOnly ? 1 : 0);

  const filterPanel = (
    <div className="space-y-5">
      <div>
        <label htmlFor="f-city" className="label">City</label>
        <select id="f-city" className="input" value={city} onChange={(e) => updateParam('city', e.target.value)}>
          <option value="">All cities</option>
          {PAKISTAN_CITIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="f-budget" className="label">Monthly rent</label>
        <select id="f-budget" className="input" value={budget} onChange={(e) => updateParam('budget', e.target.value)}>
          {BUDGET_OPTIONS.map((b) => (
            <option key={b.value} value={b.value}>{b.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="f-type" className="label">Property type</label>
        <select id="f-type" className="input" value={type} onChange={(e) => updateParam('type', e.target.value)}>
          <option value="">Any type</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="f-beds" className="label">Bedrooms (minimum)</label>
        <select id="f-beds" className="input" value={beds} onChange={(e) => updateParam('beds', e.target.value)}>
          <option value="">Any</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>{n}+</option>
          ))}
        </select>
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-navy-100 bg-mint-50 px-3.5 py-3">
        <input
          type="checkbox"
          checked={availableOnly}
          onChange={(e) => updateParam('available', e.target.checked ? '1' : '')}
          className="h-4 w-4 accent-teal-600"
        />
        <span className="text-sm font-medium text-navy-800">Available now only</span>
      </label>
      {activeFilterCount > 0 && (
        <button
          onClick={() => setSearchParams({}, { replace: true })}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-navy-200 px-3 py-2 text-sm font-medium text-navy-600 hover:bg-navy-50"
        >
          <X size={14} /> Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-navy-50/50">
      <div className="border-b border-navy-100 bg-white">
        <div className="container-hp py-8">
          <h1 className="text-3xl font-semibold">Find a house</h1>
          <p className="mt-1.5 text-navy-600">Browse rental homes across Pakistan and filter for what matters to you.</p>
          <form
            className="mt-5 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              updateParam('q', searchInput.trim());
            }}
          >
            <div className="relative flex-1">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by title, area or city — e.g. DHA, F-11, Model Town"
                className="input pl-10"
                aria-label="Search properties"
              />
            </div>
            <button type="submit" className="btn-primary shrink-0">Search</button>
          </form>
        </div>
      </div>

      <div className="container-hp grid gap-8 py-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="card sticky top-24 p-5">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-navy-700">
              <SlidersHorizontal size={15} /> Filters
            </h2>
            {filterPanel}
          </div>
        </aside>

        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-navy-600" aria-live="polite">
              {loading ? 'Searching…' : `${properties.length} home${properties.length === 1 ? '' : 's'} found`}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilters(true)}
                className="btn-secondary lg:hidden"
                aria-expanded={showFilters}
              >
                <SlidersHorizontal size={15} /> Filters
                {activeFilterCount > 0 && (
                  <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-xs text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="input w-auto py-2 text-sm"
                aria-label="Sort results"
              >
                <option value="newest">Newest first</option>
                <option value="rent-asc">Rent: low to high</option>
                <option value="rent-desc">Rent: high to low</option>
              </select>
            </div>
          </div>

          {loading ? (
            <PageLoader label="Searching homes…" />
          ) : error ? (
            <ErrorState title="Something went wrong" message={error} retry={() => setSearchParams(searchParams)} />
          ) : properties.length === 0 ? (
            <EmptyState
              icon={<Search size={36} />}
              title="No homes match your search"
              message="Try widening your budget, choosing a different city, or clearing some filters."
              action={
                <button onClick={() => setSearchParams({}, { replace: true })} className="btn-primary">
                  Clear all filters
                </button>
              }
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {properties.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setShowFilters(false)} />
          <div className="absolute inset-y-0 right-0 w-full max-w-xs overflow-y-auto bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-700">Filters</h2>
              <button onClick={() => setShowFilters(false)} aria-label="Close filters" className="rounded-lg p-1.5 text-navy-500 hover:bg-navy-50">
                <X size={20} />
              </button>
            </div>
            {filterPanel}
            <button onClick={() => setShowFilters(false)} className="btn-primary mt-6 w-full">
              Show {properties.length} result{properties.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
