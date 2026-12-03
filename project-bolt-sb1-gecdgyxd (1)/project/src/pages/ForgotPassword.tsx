import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, MailCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { notify } from '@/components/Toast';

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch {
      setError('We could not send the reset email. Please check the address and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-hp flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="card p-8">
          {sent ? (
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <MailCheck size={22} />
              </div>
              <h1 className="mt-4 text-2xl font-semibold">Check your inbox</h1>
              <p className="mt-2 text-sm leading-relaxed text-navy-600">
                We have sent a password reset link to <strong className="text-navy-900">{email}</strong>. Open the
                email and follow the link to choose a new password.
              </p>
              <Link to="/login" className="btn-primary mt-6 w-full py-3">Back to Log In</Link>
            </div>
          ) : (
            <>
              <div className="text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                  <KeyRound size={22} />
                </div>
                <h1 className="mt-4 text-2xl font-semibold">Forgot your password?</h1>
                <p className="mt-1.5 text-sm text-navy-500">
                  Enter the email you registered with and we will send you a reset link.
                </p>
              </div>
              {error && (
                <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="fp-email" className="label">Email address</label>
                  <input
                    id="fp-email"
                    type="email"
                    required
                    autoComplete="email"
                    className="input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                  {busy ? 'Sending…' : 'Send Reset Link'}
                </button>
              </form>
              <p className="mt-6 text-center text-sm text-navy-600">
                Remembered it?{' '}
                <Link to="/login" className="font-semibold text-teal-700 hover:underline">Back to log in</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
