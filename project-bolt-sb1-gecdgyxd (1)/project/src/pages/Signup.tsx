import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus, Building2, KeyRound } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import type { Role } from '@/lib/types';
import { notify } from '@/components/Toast';

export default function Signup() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [role, setRole] = useState<Role>(searchParams.get('role') === 'landlord' ? 'landlord' : 'tenant');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function validate(): string | null {
    if (fullName.trim().length < 3) return 'Please enter your full name.';
    if (!/^[0-9+\-\s()]{9,16}$/.test(phone.trim())) return 'Please enter a valid phone number, e.g. 0300 1234567.';
    if (password.length < 8) return 'Password must be at least 8 characters long.';
    if (password !== confirm) return 'Passwords do not match.';
    if (!agreed) return 'Please agree to the Terms and Privacy Policy to continue.';
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const { needsConfirmation } = await signUp({ fullName, email, phone, password, role });
      if (needsConfirmation) {
        notify('Account created. Please sign in to continue.', 'info');
        navigate('/login');
      } else {
        notify('Welcome to HomePoint! Your account is ready.');
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      const msg = err instanceof Error && err.message.toLowerCase().includes('already registered')
        ? 'An account with this email already exists. Try logging in instead.'
        : 'We could not create your account. Please try again in a moment.';
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-hp flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
      <div className="w-full max-w-lg">
        <div className="card p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <UserPlus size={22} />
            </div>
            <h1 className="mt-4 text-2xl font-semibold">Create your account</h1>
            <p className="mt-1.5 text-sm text-navy-500">Join HomePoint as a tenant or landlord</p>
          </div>

          {error && (
            <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <fieldset>
              <legend className="label">I am joining as a…</legend>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { value: 'tenant', icon: KeyRound, title: 'Tenant', text: 'I want to find a home' },
                    { value: 'landlord', icon: Building2, title: 'Landlord', text: 'I want to list properties' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRole(opt.value)}
                    aria-pressed={role === opt.value}
                    className={`rounded-xl border-2 p-4 text-left transition ${
                      role === opt.value
                        ? 'border-teal-600 bg-teal-50'
                        : 'border-navy-100 bg-white hover:border-navy-200'
                    }`}
                  >
                    <opt.icon size={20} className={role === opt.value ? 'text-teal-700' : 'text-navy-400'} />
                    <p className={`mt-2 text-sm font-semibold ${role === opt.value ? 'text-teal-800' : 'text-navy-800'}`}>
                      {opt.title}
                    </p>
                    <p className="text-xs text-navy-500">{opt.text}</p>
                  </button>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="su-name" className="label">Full name</label>
              <input id="su-name" className="input" required autoComplete="name" placeholder="e.g. Ahmed Raza" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="su-email" className="label">Email address</label>
                <input id="su-email" type="email" className="input" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label htmlFor="su-phone" className="label">Phone number</label>
                <input id="su-phone" type="tel" className="input" required autoComplete="tel" placeholder="0300 1234567" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="su-pass" className="label">Password</label>
                <input id="su-pass" type="password" className="input" required autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div>
                <label htmlFor="su-confirm" className="label">Confirm password</label>
                <input id="su-confirm" type="password" className="input" required autoComplete="new-password" placeholder="Repeat password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-navy-700">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-600" />
              <span>
                I agree to the{' '}
                <Link to="/terms" className="font-medium text-teal-700 hover:underline" target="_blank">Terms and Conditions</Link>{' '}
                and{' '}
                <Link to="/privacy" className="font-medium text-teal-700 hover:underline" target="_blank">Privacy Policy</Link>.
              </span>
            </label>

            <button type="submit" disabled={busy} className="btn-primary w-full py-3">
              {busy ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-navy-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-teal-700 hover:underline">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
