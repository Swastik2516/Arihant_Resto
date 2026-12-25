import Image from 'next/image';
import Link from 'next/link';

const MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=Arihant+Resto,+Railway+Station+Road,+Opposite+BPCL+Pump,+Raibag,+Belagavi,+Karnataka+591317';
const IG_URL = 'https://www.instagram.com/arihantresto_108/';
const WA_URL = 'https://wa.me/919986593284?text=Hi%20Hotel%20Arihant%2C%20I%20would%20like%20to%20place%20an%20order.';

const QUICK_LINKS = [
  { label: 'Home',    href: '#home' },
  { label: 'About Us', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

const LEGAL_LINKS = [
  { label: 'Privacy Policy',     href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms' },
];

export default function HomeFooter() {
  return (
    <footer className="bg-[#0a0c0f] border-t border-white/8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">

          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="relative h-10 w-10 overflow-hidden rounded-full ring-2 ring-[#C49A45]/50 shrink-0">
                <Image
                  src="/arihant-logo.png"
                  alt="Hotel Arihant — Pure Veg Family Restaurant Raibag"
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              </div>
              <div>
                <p className="text-sm font-bold tracking-widest text-[#C49A45] uppercase">
                  Hotel Arihant
                </p>
                <p className="text-[10px] text-white/40">Pure Veg Family Restaurant</p>
              </div>
            </div>
            <p className="text-xs text-white/45 leading-relaxed max-w-xs">
              A pure vegetarian family restaurant in Raibag, Karnataka, serving freshly prepared
              authentic food with warmth and care.
            </p>
            {/* Social icons */}
            <div className="mt-5 flex gap-3">
              <a
                href={IG_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Hotel Arihant on Instagram"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/40 hover:border-[#C49A45]/50 hover:text-[#C49A45] transition-colors"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
                </svg>
              </a>
              <a
                href={WA_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Hotel Arihant on WhatsApp"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/40 hover:border-green-500/50 hover:text-green-400 transition-colors"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#C49A45] uppercase mb-4">
              Quick Links
            </p>
            <ul className="space-y-2.5">
              {QUICK_LINKS.map(l => (
                <li key={l.label}>
                  <a href={l.href} className="text-xs text-white/50 hover:text-[#C49A45] transition-colors">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#C49A45] uppercase mb-4">
              Legal
            </p>
            <ul className="space-y-2.5">
              {LEGAL_LINKS.map(l => (
                <li key={l.label}>
                  <Link href={l.href} className="text-xs text-white/50 hover:text-[#C49A45] transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[#C49A45] uppercase mb-4">
              Contact
            </p>
            <ul className="space-y-3">
              <li>
                <a
                  href="tel:+919986593284"
                  className="text-xs text-white/50 hover:text-[#C49A45] transition-colors"
                >
                  +91 99865 93284
                </a>
              </li>
              <li>
                <a
                  href={MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-white/50 hover:text-[#C49A45] transition-colors leading-relaxed block"
                >
                  Railway Station Road, Opposite BPCL Pump,<br />
                  Raibag, Belagavi – 591317
                </a>
              </li>
              <li>
                <a
                  href={IG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-white/50 hover:text-[#C49A45] transition-colors"
                >
                  @arihantresto_108
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 border-t border-white/8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-white/30">
            © {new Date().getFullYear()} Hotel Arihant. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy-policy" className="text-xs text-white/30 hover:text-[#C49A45] transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-xs text-white/30 hover:text-[#C49A45] transition-colors">
              Terms
            </Link>
            <Link href="/login" className="text-xs text-white/30 hover:text-[#C49A45] transition-colors">
              Staff Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
