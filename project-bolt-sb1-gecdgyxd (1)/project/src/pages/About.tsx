import { Link } from 'react-router-dom';
import { Target, ShieldCheck, Users, MapPinned, HeartHandshake, Building2 } from 'lucide-react';

export default function About() {
  return (
    <div>
      <section className="bg-mint-50 py-16">
        <div className="container-hp max-w-3xl text-center">
          <span className="badge bg-teal-100 text-teal-800 ring-1 ring-teal-200">About HomePoint</span>
          <h1 className="mt-4 text-4xl font-semibold leading-tight">
            A simpler way to rent homes in Pakistan
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-navy-600">
            HomePoint is a house rental management system built for tenants and landlords across Pakistan. We bring
            searching, listing, requesting and communicating into one trusted place — so renting feels less like
            paperwork and more like moving in.
          </p>
        </div>
      </section>

      <section className="container-hp py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold">Why we built HomePoint</h2>
            <div className="mt-4 space-y-4 text-navy-700 leading-relaxed">
              <p>
                Renting a home in Pakistan too often means scattered phone calls, unlisted commissions and listings
                that no longer exist. Tenants waste weekends visiting places that were let weeks ago. Landlords
                struggle to reach serious, verified tenants without paying a broker's cut.
              </p>
              <p>
                HomePoint fixes this by giving both sides one shared, honest view. Every listing shows the real
                monthly rent in rupees, the deposit, the furnishing and the exact location. Tenants send rental
                requests straight to the landlord, and landlords accept or decline with a click — no middlemen, no
                surprises.
              </p>
              <p>
                Whether you are a family looking in Faisalabad, a student needing a room in Lahore, or a landlord
                with a portion to let in Islamabad, HomePoint keeps the whole journey organised from first search to
                signed agreement.
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: Target, title: 'Our mission', text: 'Make every rental in Pakistan simple, transparent and fair for both sides.' },
              { icon: ShieldCheck, title: 'Trust first', text: 'Secure accounts, protected dashboards and honest listings you can rely on.' },
              { icon: Users, title: 'For everyone', text: 'Tenants, families, students, landlords and property managers — one platform.' },
              { icon: MapPinned, title: 'Local by design', text: 'Built around Pakistani cities, neighbourhoods and rupee budgets.' },
              { icon: HeartHandshake, title: 'No commissions', text: 'Tenants and landlords talk directly. Nobody pays a middleman.' },
              { icon: Building2, title: 'Every home type', text: 'Houses, flats, apartments, upper and lower portions, and single rooms.' },
            ].map((c) => (
              <div key={c.title} className="card p-5">
                <c.icon size={22} className="text-teal-600" />
                <h3 className="mt-3 font-semibold">{c.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-navy-600">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-navy-50/60 py-16">
        <div className="container-hp grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-2xl font-semibold">How HomePoint works</h2>
            <ol className="mt-6 space-y-6">
              {[
                { step: '1', title: 'Create your account', text: 'Sign up as a tenant to find homes, or as a landlord to list your properties.' },
                { step: '2', title: 'Search or publish', text: 'Tenants filter by city, budget and size. Landlords add photos, rent and details.' },
                { step: '3', title: 'Connect directly', text: 'Save favourites, send rental requests and chat with the other side.' },
                { step: '4', title: 'Move forward', text: 'Landlords accept or decline requests and manage tenants from their dashboard.' },
              ].map((s) => (
                <li key={s.step} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-600 font-display text-sm font-semibold text-white">
                    {s.step}
                  </span>
                  <div>
                    <h3 className="font-semibold">{s.title}</h3>
                    <p className="mt-0.5 text-sm text-navy-600">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="card bg-white p-8 text-center">
            <p className="font-display text-3xl font-semibold text-teal-700">Ready when you are</p>
            <p className="mx-auto mt-3 max-w-sm text-navy-600">
              Join HomePoint today — browsing is free, and setting up your account takes less than two minutes.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/signup?role=tenant" className="btn-primary">Sign Up as Tenant</Link>
              <Link to="/signup?role=landlord" className="btn-outline">Sign Up as Landlord</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
