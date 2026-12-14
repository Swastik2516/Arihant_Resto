import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for Arihant Resto — how we collect, use and protect your personal information.',
  robots: { index: true, follow: true },
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#FAF7F0] py-16 px-4">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-xs text-[#C49A45] hover:underline mb-6 inline-block">
          ← Back to Home
        </Link>

        <h1 className="text-3xl font-bold text-[#101418] mb-2">Privacy Policy</h1>
        <p className="text-sm text-slate-500 mb-8">Last updated: June 2025</p>

        <div className="prose prose-slate max-w-none space-y-6 text-sm text-slate-700 leading-relaxed">

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">1. Information We Collect</h2>
            <p>
              When you register or place an order on Arihant Resto, we collect your name, email
              address, phone number and delivery address. We do not collect payment card details —
              all payments are handled in person (cash, UPI on delivery or pay at restaurant).
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">2. How We Use Your Information</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>To process and deliver your food orders.</li>
              <li>To send order confirmation and status updates.</li>
              <li>To calculate delivery charges based on your location.</li>
              <li>To improve our menu and services.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">3. Data Storage &amp; Security</h2>
            <p>
              Your data is stored securely on MongoDB Atlas with encrypted connections. Passwords
              are hashed using bcrypt and are never stored in plain text. We use HTTP-only cookies
              for session management.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">4. Location Data</h2>
            <p>
              If you choose to share your GPS location for delivery, it is used solely to calculate
              the delivery distance and charge. Location data is stored with your order record for
              operational purposes only.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">5. Third-Party Services</h2>
            <p>
              We use Google Maps for location and directions. Google&apos;s privacy policy applies
              to map embeds and direction links. We do not share your personal data with any
              advertising networks.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">6. Your Rights</h2>
            <p>
              You may update your profile or delete your account at any time from your customer
              dashboard. Account deletion anonymises your personal data while preserving order
              history for business records.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">7. Contact</h2>
            <p>
              For any privacy concerns, contact us at{' '}
              <a href="tel:+919986593284" className="text-[#C49A45] hover:underline">
                +91 99865 93284
              </a>{' '}
              or visit us at Railway Station Road, Opposite BPCL Pump, Raibag, Belagavi – 591317.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
