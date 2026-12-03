export default function PrivacyPolicy() {
  return (
    <div className="container-hp max-w-3xl py-14">
      <h1 className="text-3xl font-semibold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-navy-500">Last updated: December 2026</p>
      <div className="mt-8 space-y-6 leading-relaxed text-navy-700">
        <section>
          <h2 className="text-lg font-semibold text-navy-900">Information we collect</h2>
          <p className="mt-2">
            When you register with HomePoint we collect your full name, email address, phone number and account type
            (tenant or landlord). If you are a landlord, we also store the property details and photographs you
            publish. When you use the platform we store your saved homes, rental requests and messages.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-navy-900">How we use your information</h2>
          <p className="mt-2">
            Your information is used only to operate HomePoint: showing your listings to prospective tenants,
            delivering rental requests and messages, personalising your dashboard, and securing your account. We
            never sell your personal information to third parties.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-navy-900">Who can see your data</h2>
          <p className="mt-2">
            Published property listings and landlord names are visible to all visitors. Your personal contact
            details are shared with the other party only when you contact them, send a rental request, or accept
            their request. Landlord contact details become visible to a tenant once the tenant gets in touch.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-navy-900">Security</h2>
          <p className="mt-2">
            Passwords are stored and verified by our authentication provider and are never visible to HomePoint.
            All data is transmitted over encrypted connections and protected by database-level access rules that
            restrict each user to their own information.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-navy-900">Your choices</h2>
          <p className="mt-2">
            You can update your name and phone number from your profile page at any time, remove saved homes, and
            delete your property listings. To close your account entirely, contact us at support@homepoint.pk.
          </p>
        </section>
      </div>
    </div>
  );
}
