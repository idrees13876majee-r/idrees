import { useState } from 'react';
import { UserRound, Mail, Phone, CalendarDays, BadgeCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/types';
import { notify } from '@/components/Toast';

export default function ProfileSettings() {
  const { profile, saveProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!profile) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (fullName.trim().length < 3) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[0-9+\-\s()]{9,16}$/.test(phone.trim())) {
      setError('Please enter a valid phone number, e.g. 0300 1234567.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await saveProfile({ full_name: fullName.trim(), phone: phone.trim() });
      notify('Your profile has been updated.');
    } catch {
      setError('We could not save your changes. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">My profile</h1>
        <p className="mt-1 text-sm text-navy-600">Keep your account details up to date.</p>
      </div>

      <div className="card p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-600 text-xl font-semibold text-white">
            {profile.full_name.charAt(0).toUpperCase() || 'H'}
          </div>
          <div>
            <p className="text-lg font-semibold text-navy-900">{profile.full_name}</p>
            <span className="badge mt-1 bg-teal-50 text-teal-700 ring-1 ring-teal-200">
              <BadgeCheck size={12} /> <span className="capitalize">{profile.role}</span> account
            </span>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-navy-100 bg-mint-50 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-navy-500"><Mail size={13} className="text-teal-600" /> Email</dt>
            <dd className="mt-1 truncate text-sm font-semibold text-navy-900">{profile.email}</dd>
          </div>
          <div className="rounded-lg border border-navy-100 bg-mint-50 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-navy-500"><Phone size={13} className="text-teal-600" /> Phone</dt>
            <dd className="mt-1 text-sm font-semibold text-navy-900">{profile.phone || '—'}</dd>
          </div>
          <div className="rounded-lg border border-navy-100 bg-mint-50 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-navy-500"><CalendarDays size={13} className="text-teal-600" /> Member since</dt>
            <dd className="mt-1 text-sm font-semibold text-navy-900">{timeAgo(profile.created_at)}</dd>
          </div>
        </dl>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <UserRound size={18} className="text-teal-600" /> Edit details
        </h2>
        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="pr-name" className="label">Full name</label>
          <input id="pr-name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="pr-phone" className="label">Phone number</label>
          <input id="pr-phone" type="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          <p className="mt-1.5 text-xs text-navy-500">
            Landlords and tenants see your phone only when you are in contact about a property.
          </p>
        </div>
        <div>
          <label htmlFor="pr-email-static" className="label">Email address</label>
          <input id="pr-email-static" className="input bg-navy-50 text-navy-500" value={profile.email} disabled />
          <p className="mt-1.5 text-xs text-navy-500">Your login email cannot be changed here.</p>
        </div>
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? 'Saving…' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
