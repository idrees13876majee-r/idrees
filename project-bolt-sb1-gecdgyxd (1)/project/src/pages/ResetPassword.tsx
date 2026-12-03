import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { notify } from '@/components/Toast';

export default function ResetPassword() {
  const { session, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasRecoverySession = !!session;

  useEffect(() => {
    // Supabase delivers the recovery link as a session in the URL fragment;
    // detectSessionInUrl in our client picks it up. If nothing arrived the
    // link is missing, expired or already used.
  }, [hasRecoverySession]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await updatePassword(password);
      notify('Password updated. You can use it to sign in now.');
      navigate('/dashboard', { replace: true });
    } catch {
      setError('We could not update your password. The reset link may have expired — please request a new one.');
    } finally {
      setBusy(false);
    }
  }

  if (!hasRecoverySession) {
    return (
      <div className="container-hp flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
        <div className="card max-w-md p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertTriangle size={22} />
          </div>
          <h1 className="mt-4 text-2xl font-semibold">Link expired</h1>
          <p className="mt-2 text-sm leading-relaxed text-navy-600">
            This password reset link is invalid, expired or has already been used. Request a fresh link to continue.
          </p>
          <Link to="/forgot-password" className="btn-primary mt-6 w-full py-3">Request New Link</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-hp flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="card p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <ShieldCheck size={22} />
            </div>
            <h1 className="mt-4 text-2xl font-semibold">Choose a new password</h1>
            <p className="mt-1.5 text-sm text-navy-500">Pick something strong that you have not used before.</p>
          </div>
          {error && (
            <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="rp-pass" className="label">New password</label>
              <input
                id="rp-pass"
                type="password"
                required
                autoComplete="new-password"
                className="input"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="rp-confirm" className="label">Confirm new password</label>
              <input
                id="rp-confirm"
                type="password"
                required
                autoComplete="new-password"
                className="input"
                placeholder="Repeat new password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <button type="submit" disabled={busy} className="btn-primary w-full py-3">
              {busy ? 'Updating…' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
