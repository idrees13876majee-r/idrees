import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { notify } from '@/components/Toast';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email, password);
      notify('Welcome back to HomePoint.');
      navigate(from ?? '/dashboard', { replace: true });
    } catch (err) {
      const message = err instanceof Error && err.message.includes('Invalid login')
        ? 'Incorrect email or password. Please try again.'
        : err instanceof Error && err.message.includes('Email not confirmed')
          ? 'Please confirm your email address first — check your inbox for the verification link.'
          : 'We could not sign you in. Please check your connection and try again.';
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-hp flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="card p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <LogIn size={22} />
            </div>
            <h1 className="mt-4 text-2xl font-semibold">Welcome back</h1>
            <p className="mt-1.5 text-sm text-navy-500">Sign in to your HomePoint account</p>
          </div>

          {error && (
            <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="label">Email address</label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="login-password" className="label">Password</label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                className="input"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-sm font-medium text-teal-700 hover:underline">
                Forgot password?
              </Link>
            </div>
            <button type="submit" disabled={busy} className="btn-primary w-full py-3">
              {busy ? 'Signing in…' : 'Log In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-navy-600">
            New to HomePoint?{' '}
            <Link to="/signup" className="font-semibold text-teal-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
