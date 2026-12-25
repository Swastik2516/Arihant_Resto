import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'Terms and Conditions for using Hotel Arihant online ordering service.',
  robots: { index: true, follow: true },
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#FAF7F0] py-16 px-4">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-xs text-[#C49A45] hover:underline mb-6 inline-block">
          ← Back to Home
        </Link>

        <h1 className="text-3xl font-bold text-[#101418] mb-2">Terms &amp; Conditions</h1>
        <p className="text-sm text-slate-500 mb-8">Last updated: June 2025</p>

        <div className="prose prose-slate max-w-none space-y-6 text-sm text-slate-700 leading-relaxed">

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">1. Acceptance of Terms</h2>
            <p>
              By registering or placing an order on the Hotel Arihant website, you agree to these
              Terms and Conditions. If you do not agree, please do not use our online ordering
              service.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">2. Online Ordering</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Orders are subject to availability and restaurant operating hours.</li>
              <li>Prices displayed are in Indian Rupees (₹) and inclusive of applicable taxes.</li>
              <li>Delivery charges are calculated based on distance from the restaurant.</li>
              <li>Minimum order amounts may apply for home delivery.</li>
              <li>Orders can only be cancelled while in PENDING status.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">3. Delivery</h2>
            <p>
              Delivery is available within the service area of Raibag. Delivery times are
              estimates and may vary based on distance, traffic and order volume. Hotel Arihant
              is not liable for delays caused by factors outside our control.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">4. Payment</h2>
            <p>
              We currently accept Cash on Delivery, UPI on Delivery and Pay at Restaurant.
              Payment is due at the time of delivery or pickup. We do not store any payment
              card information.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">5. Menu &amp; Pricing</h2>
            <p>
              Menu items and prices are subject to change without prior notice. All items are
              100% vegetarian. We reserve the right to substitute unavailable items with
              similar alternatives after informing the customer.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">6. User Accounts</h2>
            <p>
              You are responsible for maintaining the confidentiality of your account credentials.
              You must provide accurate information during registration. We reserve the right to
              suspend accounts that violate these terms.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">7. Limitation of Liability</h2>
            <p>
              Hotel Arihant&apos;s liability is limited to the value of the order placed. We are
              not liable for indirect, incidental or consequential damages arising from the use
              of our service.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#101418] mb-2">8. Contact</h2>
            <p>
              For any queries regarding these terms, contact us at{' '}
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
