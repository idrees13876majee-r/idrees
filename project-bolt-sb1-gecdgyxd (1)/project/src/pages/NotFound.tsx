import { Link } from 'react-router-dom';
import { Compass, Home, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="container-hp flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-mint-50 text-teal-600">
        <Compass size={30} />
      </div>
      <p className="mt-6 font-display text-6xl font-semibold text-navy-900">404</p>
      <h1 className="mt-3 text-2xl font-semibold">This page has moved out</h1>
      <p className="mt-2 max-w-md text-navy-600">
        The page you are looking for does not exist or may have been removed. Let's get you back to somewhere
        comfortable.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">
          <Home size={16} /> Go Home
        </Link>
        <Link to="/find-house" className="btn-outline">
          <Search size={16} /> Find a House
        </Link>
      </div>
    </div>
  );
}
