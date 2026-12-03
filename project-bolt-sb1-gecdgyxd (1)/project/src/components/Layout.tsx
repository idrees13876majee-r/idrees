import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Home as HomeIcon, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '@/lib/auth';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2" aria-label="HomePoint home">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-lg ${light ? 'bg-white/15' : 'bg-teal-600'}`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M3.5 11 12 4l8.5 7"
            stroke="white"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6 10.5V20h12v-9.5"
            stroke="white"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="14.5" r="1.8" fill="white" />
        </svg>
      </span>
      <span className={`font-display text-xl font-semibold tracking-tight ${light ? 'text-white' : 'text-navy-900'}`}>
        Home<span className="text-teal-500">Point</span>
      </span>
    </Link>
  );
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'text-teal-700 bg-teal-50' : 'text-navy-700 hover:text-teal-700 hover:bg-mint-50'
  }`;

export function PublicHeader() {
  const { session, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  async function handleSignOut() {
    await signOut();
    setOpen(false);
    navigate('/');
  }

  const links = (
    <>
      <NavLink to="/" end className={navLinkClass} onClick={() => setOpen(false)}>
        Home
      </NavLink>
      <NavLink to="/find-house" className={navLinkClass} onClick={() => setOpen(false)}>
        Find House
      </NavLink>
      <NavLink to="/about" className={navLinkClass} onClick={() => setOpen(false)}>
        About
      </NavLink>
    </>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-navy-100 bg-white/95 backdrop-blur">
      <div className="container-hp flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">{links}</nav>
        </div>
        <div className="hidden items-center gap-3 md:flex">
          {session && profile ? (
            <>
              <Link to="/dashboard" className="btn-secondary">
                My Dashboard
              </Link>
              <button onClick={handleSignOut} className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-navy-600 hover:bg-navy-50 hover:text-navy-900">
                <LogOut size={15} /> Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary">
                Log In
              </Link>
              <Link to="/signup" className="btn-primary">
                Sign Up
              </Link>
            </>
          )}
        </div>
        <button
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-navy-200 text-navy-700 md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <div className="border-t border-navy-100 bg-white px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col gap-1">{links}</nav>
          <div className="mt-3 flex flex-col gap-2">
            {session && profile ? (
              <>
                <Link to="/dashboard" className="btn-primary w-full" onClick={() => setOpen(false)}>
                  My Dashboard
                </Link>
                <button onClick={handleSignOut} className="btn-secondary w-full">
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary w-full" onClick={() => setOpen(false)}>
                  Log In
                </Link>
                <Link to="/signup" className="btn-primary w-full" onClick={() => setOpen(false)}>
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-auto bg-navy-950 text-navy-200">
      <div className="container-hp grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-navy-300">
            HomePoint connects tenants and landlords across Pakistan, making every rental simple, transparent and
            secure.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Explore</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            <li><Link to="/find-house" className="hover:text-white">Find a House</Link></li>
            <li><Link to="/about" className="hover:text-white">About HomePoint</Link></li>
            <li><Link to="/signup" className="hover:text-white">Create an Account</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Legal</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-white">Terms and Conditions</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Contact</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li className="flex items-center gap-2"><HomeIcon size={15} className="text-teal-400" /> Gulberg III, Lahore, Pakistan</li>
            <li>support@homepoint.pk</li>
            <li>+92 3491683186</li>
             <li>+92 3162447809</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-navy-900 py-5">
        <p className="container-hp text-xs text-navy-400">
          © {new Date().getFullYear()} HomePoint. A house rental management system for Pakistan.
        </p>
      </div>
    </footer>
  );
}
