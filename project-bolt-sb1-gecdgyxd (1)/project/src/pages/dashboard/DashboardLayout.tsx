import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, Home, Heart, FileText, MessageSquare, UserRound,
  Building2, PlusSquare, Inbox, Users, LogOut, Menu, X, Bell,
} from 'lucide-react';
import { Logo } from '@/components/Layout';
import { useAuth } from '@/lib/auth';

interface DashboardLink {
  to: string;
  icon: typeof LayoutDashboard;
  label: string;
  end?: boolean;
}


export default function DashboardLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (!profile) return <Navigate to="/login" replace />;

  const isLandlord = profile.role === 'landlord';

  const links: DashboardLink[] = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Overview', end: true },
    { to: '/dashboard/properties', icon: Building2, label: 'My Properties' },
    { to: '/dashboard/properties/add', icon: PlusSquare, label: 'Add Property' },
    { to: '/dashboard/incoming-requests', icon: Inbox, label: 'Rental Requests' },
    { to: '/dashboard/tenants', icon: Users, label: 'Tenants' },
    { to: '/dashboard/messages', icon: MessageSquare, label: 'Messages' },
    { to: '/dashboard/profile', icon: UserRound, label: 'My Profile' },
  ];

  const tenantLinks: DashboardLink[] = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Overview', end: true },
    { to: '/find-house', icon: Home, label: 'Find a House' },
    { to: '/dashboard/saved', icon: Heart, label: 'Saved Homes' },
    { to: '/dashboard/requests', icon: FileText, label: 'My Requests' },
    { to: '/dashboard/messages', icon: MessageSquare, label: 'Messages' },
    { to: '/dashboard/profile', icon: UserRound, label: 'My Profile' },
  ];

  const navLinks = isLandlord ? links : tenantLinks;


  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <Logo />
      </div>
      <nav className="flex-1 space-y-1 px-3" aria-label="Dashboard">
        {navLinks.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? 'bg-teal-50 text-teal-700' : 'text-navy-600 hover:bg-navy-50 hover:text-navy-900'
              }`
            }
          >
            <l.icon size={18} className="shrink-0" /> {l.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-navy-100 p-4">
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-600 font-semibold text-white">
            {profile.full_name.charAt(0).toUpperCase() || 'H'}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-navy-900">{profile.full_name}</p>
            <p className="text-xs capitalize text-navy-500">{profile.role}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="ml-auto rounded-lg p-2 text-navy-400 hover:bg-navy-50 hover:text-red-600"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-navy-50/50">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-navy-100 bg-white lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">
            {sidebar}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-navy-100 bg-white/95 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-navy-200 text-navy-700 lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div className="lg:hidden">
              <Logo />
            </div>
            <span className="badge hidden bg-teal-50 text-teal-700 ring-1 ring-teal-200 sm:inline-flex lg:hidden xl:inline-flex">
              {isLandlord ? 'Landlord workspace' : 'Tenant workspace'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <NavLink
              to="/"
              className="rounded-lg px-3 py-2 text-sm font-medium text-navy-600 hover:bg-navy-50 hover:text-navy-900"
            >
              Browse listings
            </NavLink>
            <span className="flex h-9 w-9 items-center justify-center rounded-full text-navy-400" title="Notifications">
              <Bell size={18} />
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
