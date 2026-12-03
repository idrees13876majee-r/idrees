import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, ArrowRight, ShieldCheck, Handshake, ClipboardCheck, Building2, KeyRound } from 'lucide-react';
import { fetchPublishedProperties } from '@/lib/api';
import type { Property } from '@/lib/types';
import { PAKISTAN_CITIES, PROPERTY_TYPES } from '@/lib/types';
import { PropertyCard } from '@/components/PropertyCard';
import { ErrorState } from '@/components/States';
import { useNavigate } from 'react-router-dom';

function HeroArt() {
  return (
    <div className="relative hidden lg:block" aria-hidden="true">
      <svg viewBox="0 0 420 340" className="w-full" fill="none">
        <rect x="30" y="140" width="150" height="170" rx="8" fill="#ffffff" stroke="#c7d5e8" strokeWidth="3" />
        <path d="M20 145 105 75l85 70" fill="#ffffff" stroke="#1a836b" strokeWidth="4" strokeLinejoin="round" />
        <rect x="85" y="240" width="40" height="70" rx="4" fill="#e2f4ea" stroke="#1a836b" strokeWidth="3" />
        <rect x="50" y="170" width="34" height="30" rx="3" fill="#eefbf6" stroke="#2d4a6e" strokeWidth="3" />
        <rect x="126" y="170" width="34" height="30" rx="3" fill="#eefbf6" stroke="#2d4a6e" strokeWidth="3" />
        <rect x="210" y="180" width="130" height="130" rx="8" fill="#ffffff" stroke="#c7d5e8" strokeWidth="3" />
        <rect x="240" y="210" width="30" height="26" rx="3" fill="#eefbf6" stroke="#2d4a6e" strokeWidth="3" />
        <rect x="286" y="210" width="30" height="26" rx="3" fill="#eefbf6" stroke="#2d4a6e" strokeWidth="3" />
        <rect x="250" y="262" width="34" height="48" rx="4" fill="#e2f4ea" stroke="#1a836b" strokeWidth="3" />
        <circle cx="365" cy="80" r="26" fill="#d7f5ea" />
        <path d="M60 60c22-18 60-24 92-10" stroke="#9bb6d5" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 10" />
        <path d="M330 40c26 8 44 28 48 54" stroke="#7cd8bd" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 10" />
      </svg>
      <div className="absolute -left-2 bottom-8 rounded-xl border border-navy-100 bg-white p-4 shadow-card">
        <p className="text-xs font-medium text-navy-500">Median rent, Lahore</p>
        <p className="mt-1 font-display text-2xl font-semibold text-navy-900">Rs 85,000<span className="text-sm font-normal text-navy-500">/mo</span></p>
      </div>
      <div className="absolute right-4 top-2 rounded-xl border border-navy-100 bg-white p-4 shadow-card">
        <p className="text-xs font-medium text-navy-500">Cities covered</p>
        <p className="mt-1 font-display text-2xl font-semibold text-teal-600">10+</p>
      </div>
    </div>
  );
}

export default function Home() {
  const [featured, setFeatured] = useState<Property[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [city, setCity] = useState('');
  const [budget, setBudget] = useState('');
  const [type, setType] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchPublishedProperties({ availableOnly: true, sort: 'newest' })
      .then((rows) => {
        if (alive) setFeatured(rows.slice(0, 6));
      })
      .catch(() => alive && setError('We could not load the latest listings. Please try again.'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (budget) params.set('maxRent', budget);
    if (type) params.set('type', type);
    navigate(`/find-house?${params.toString()}`);
  }

  return (
    <div>
      {/* Hero + search */}
      <section className="relative overflow-hidden bg-mint-50">
        <div className="container-hp grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="badge bg-teal-100 text-teal-800 ring-1 ring-teal-200">Pakistan's rental home platform</span>
            <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight text-navy-900 sm:text-5xl">
              Find a place. <span className="text-teal-600">Feel at home.</span>
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-navy-600 sm:text-lg">
              Discover rental homes that match your needs and budget. Browse verified listings from landlords across
              Pakistan, save your favourites and request a visit — all in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/find-house" className="btn-primary px-6 py-3">
                Explore Homes <ArrowRight size={16} />
              </Link>
              <Link to="/signup?role=landlord" className="btn-outline px-6 py-3">
                List Your Property
              </Link>
            </div>
          </div>
          <HeroArt />
        </div>

        {/* Search bar */}
        <div className="container-hp relative bottom-0 pb-10 lg:pb-16">
          <form onSubmit={submitSearch} className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4 lg:p-6" aria-label="Search properties">
            <div>
              <label htmlFor="hero-city" className="label">City or location</label>
              <select id="hero-city" className="input" value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="">All cities</option>
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="hero-budget" className="label">Monthly budget (PKR)</label>
              <select id="hero-budget" className="input" value={budget} onChange={(e) => setBudget(e.target.value)}>
                <option value="">Any budget</option>
                <option value="25000">Up to Rs 25,000</option>
                <option value="50000">Up to Rs 50,000</option>
                <option value="100000">Up to Rs 100,000</option>
                <option value="200000">Up to Rs 200,000</option>
              </select>
            </div>
            <div>
              <label htmlFor="hero-type" className="label">Property type</label>
              <select id="hero-type" className="input" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">Any type</option>
                {PROPERTY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn-primary w-full py-3">
                <Search size={16} /> Search
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* How it works */}
      <section className="container-hp py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold">Renting, without the runaround</h2>
          <p className="mt-3 text-navy-600">
            HomePoint brings tenants and landlords together on one trusted platform — no brokers, no paperwork piles,
            no guessing.
          </p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Search,
              title: 'Search with confidence',
              text: 'Filter homes by city, budget, size and furnishing. Every listing shows the full picture before you enquire.',
            },
            {
              icon: ClipboardCheck,
              title: 'Request to rent',
              text: 'Found the right place? Send a rental request directly to the landlord and track its status in your dashboard.',
            },
            {
              icon: Handshake,
              title: 'Settle in, stay connected',
              text: 'Save homes, exchange messages with the landlord and keep every agreement detail in one place.',
            },
          ].map((s) => (
            <div key={s.title} className="card p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                <s.icon size={22} />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured properties */}
      <section className="bg-navy-50/60 py-16">
        <div className="container-hp">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-semibold">Featured homes</h2>
              <p className="mt-2 text-navy-600">Freshly listed properties from landlords across Pakistan.</p>
            </div>
            <Link to="/find-house" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800">
              View all homes <ArrowRight size={15} />
            </Link>
          </div>
          <div className="mt-8">
            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="card h-80 animate-pulse bg-navy-100/50" />
                ))}
              </div>
            ) : error ? (
              <ErrorState title="Listings unavailable" message={error} retry={() => window.location.reload()} />
            ) : featured.length === 0 ? (
              <div className="card flex flex-col items-center p-10 text-center">
                <Building2 size={36} className="text-navy-300" />
                <h3 className="mt-3 font-semibold text-navy-900">No homes listed yet</h3>
                <p className="mt-1 max-w-sm text-sm text-navy-500">
                  Be the first landlord to publish a property — new listings will appear right here.
                </p>
                <Link to="/signup?role=landlord" className="btn-primary mt-5">
                  <KeyRound size={16} /> List Your Property
                </Link>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* About teaser */}
      <section className="container-hp py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="rounded-2xl bg-teal-700 p-8 text-white sm:p-12">
            <ShieldCheck size={36} className="text-teal-200" />
            <h2 className="mt-4 font-display text-3xl font-semibold text-white">Built on trust, made for Pakistan</h2>
            <p className="mt-3 leading-relaxed text-teal-100">
              HomePoint is designed around how renting really works here — from Lahore's busy quarters to quieter
              streets in Sahiwal. Landlords keep control of their listings, and tenants always know exactly what a
              home costs each month.
            </p>
            <Link to="/about" className="btn mt-6 bg-white px-6 py-3 text-teal-700 hover:bg-teal-50">
              Learn about HomePoint
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { big: 'Direct', small: 'Tenants message landlords directly — no commissions, no middlemen.' },
              { big: 'Transparent', small: 'Rent, deposit and furnishing details are shown on every listing.' },
              { big: 'Always on', small: 'Browse homes any time, from any phone, tablet or computer.' },
              { big: 'Organised', small: 'Requests, saves and conversations are kept neatly in your dashboard.' },
            ].map((c) => (
              <div key={c.big} className="card p-5">
                <p className="font-display text-xl font-semibold text-teal-700">{c.big}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{c.small}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Landlord CTA */}
      <section className="container-hp pb-20">
        <div className="card flex flex-col items-center gap-6 border-teal-200 bg-mint-50 p-10 text-center">
          <MapPin size={32} className="text-teal-600" />
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Have a property sitting empty?</h2>
            <p className="mx-auto mt-2 max-w-xl text-navy-600">
              Publish it on HomePoint in minutes. Add photos, set your rent in rupees and start receiving rental
              requests from verified tenants.
            </p>
          </div>
          <Link to="/signup?role=landlord" className="btn-primary px-6 py-3">
            Start Listing Your Property
          </Link>
        </div>
      </section>
    </div>
  );
}
