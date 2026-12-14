const MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=Arihant+Resto,+Railway+Station+Road,+Opposite+BPCL+Pump,+Raibag,+Belagavi,+Karnataka+591317';
const MAPS_EMBED =
  'https://maps.google.com/maps?q=Arihant+Resto,+Railway+Station+Road,+Raibag,+Belagavi,+Karnataka+591317&output=embed&z=16';
const PHONE = '+919986593284';
const PHONE_DISPLAY = '+91 99865 93284';
const WA_URL = `https://wa.me/919986593284?text=Hi%20Arihant%20Resto%2C%20I%20would%20like%20to%20place%20an%20order.`;
const IG_URL = 'https://www.instagram.com/arihantresto_108/';

export default function ContactSection() {
  return (
    <section id="contact" className="py-20 bg-[#FAF7F0]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center mb-12">
          <span className="inline-block text-[11px] font-bold tracking-[0.22em] text-[#C49A45] uppercase mb-3">
            Find Us
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#101418]">
            Contact &amp; Location
          </h2>
          <div className="mt-4 mx-auto flex items-center justify-center gap-2">
            <div className="h-px w-10 bg-[#C49A45]/40" />
            <div className="h-1.5 w-1.5 rounded-full bg-[#C49A45]" />
            <div className="h-px w-10 bg-[#C49A45]/40" />
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-10 items-start">

          {/* Info cards */}
          <div className="space-y-4">

            {/* Address */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-[10px] font-bold tracking-widest text-[#C49A45] uppercase mb-2">
                Address
              </p>
              <address className="not-italic text-sm text-[#101418] leading-relaxed">
                Railway Station Road, Opposite BPCL Pump,<br />
                Raibag, Belagavi, Karnataka – 591317
              </address>
              <a
                href={MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#101418] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e2a38] transition-colors"
              >
                Get Directions →
              </a>
            </div>

            {/* Phone */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-[10px] font-bold tracking-widest text-[#C49A45] uppercase mb-2">
                Phone
              </p>
              <a
                href={`tel:${PHONE}`}
                className="text-lg font-bold text-[#101418] hover:text-[#C49A45] transition-colors"
              >
                {PHONE_DISPLAY}
              </a>
              <p className="text-xs text-slate-500 mt-0.5">Tap to call us directly</p>
            </div>

            {/* Social */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-[10px] font-bold tracking-widest text-[#C49A45] uppercase mb-3">
                Connect With Us
              </p>
              <div className="flex flex-wrap gap-3">
                {/* WhatsApp */}
                <a
                  href={WA_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-xl bg-green-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-600 transition-colors"
                  aria-label="Chat on WhatsApp"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                  WhatsApp
                </a>

                {/* Instagram */}
                <a
                  href={IG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-[#101418] hover:border-[#C49A45] hover:text-[#C49A45] transition-colors"
                  aria-label="Follow Arihant Resto on Instagram"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
                  </svg>
                  @arihantresto_108
                </a>
              </div>
            </div>
          </div>

          {/* Map embed */}
          <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm h-80 lg:h-full min-h-[320px]">
            <iframe
              src={MAPS_EMBED}
              width="100%"
              height="100%"
              style={{ border: 0, minHeight: '320px' }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Arihant Resto location on Google Maps — Railway Station Road, Raibag"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
