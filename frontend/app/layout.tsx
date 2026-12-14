import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });

const SITE_URL = 'https://arihant-resto.vercel.app';
const SITE_NAME = 'Arithant Hotel';
const LOGO_URL = `${SITE_URL}/arihant-logo.png`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: 'Arithant Hotel Raibag | Pure Veg Family Restaurant & Online Food Ordering',
    template: '%s | Arithant Hotel Raibag',
  },
  description:
    'Arithant Hotel is a pure vegetarian family restaurant in Raibag, Belagavi, Karnataka. Explore our food menu, order online and get directions.',
  keywords: [
    'Arithant Hotel Raibag',
    'Arihant Resto Raibag',
    'Pure Veg Hotel in Raibag',
    'Vegetarian Restaurant Raibag',
    'Family Restaurant Raibag',
    'Online Food Delivery Raibag',
    'Pure Veg Restaurant in Raibag',
    'Food Delivery Raibag',
    'Veg restaurant Belagavi',
    'Restaurant near railway station Raibag',
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: 'Arithant Hotel Raibag | Pure Veg Family Restaurant & Online Food Ordering',
    description:
      'Arithant Hotel is a pure vegetarian family restaurant in Raibag, Belagavi, Karnataka. Explore our food menu, order online and get directions.',
    images: [
      {
        url: LOGO_URL,
        width: 512,
        height: 512,
        alt: 'Arithant Hotel — Pure Veg Family Restaurant, Raibag',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'Arithant Hotel Raibag | Pure Veg Family Restaurant',
    description:
      'Pure vegetarian family restaurant in Raibag, Karnataka. Order food online.',
    images: [LOGO_URL],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  icons: {
    icon: [
      { url: '/favicon.ico',         sizes: '32x32',   type: 'image/png' },
      { url: '/favicon-48x48.png',   sizes: '48x48',   type: 'image/png' },
      { url: '/favicon-96x96.png',   sizes: '96x96',   type: 'image/png' },
      { url: '/favicon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GSC_VERIFICATION ?? '',
  },
};

// ── JSON-LD: WebSite (controls Google Search name) ────────────────────────────
const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  alternateName: 'Arihant Resto',
  url: SITE_URL,
};

// ── JSON-LD: Restaurant (local business) ──────────────────────────────────────
const restaurantJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Restaurant',
  name: SITE_NAME,
  alternateName: 'Arihant Resto',
  description: 'Pure vegetarian family restaurant in Raibag, Belagavi, Karnataka.',
  url: SITE_URL,
  logo: LOGO_URL,
  image: LOGO_URL,
  telephone: '+919986593284',
  servesCuisine: ['Indian', 'Vegetarian'],
  priceRange: '₹₹',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Railway Station Road, Opposite BPCL Pump',
    addressLocality: 'Raibag',
    addressRegion: 'Karnataka',
    postalCode: '591317',
    addressCountry: 'IN',
  },
  geo: { '@type': 'GeoCoordinates', latitude: 16.4678, longitude: 74.7659 },
  sameAs: ['https://www.instagram.com/arihantresto_108/'],
  hasMenu: `${SITE_URL}/#menu`,
  menu: `${SITE_URL}/#menu`,
  acceptsReservations: false,
  currenciesAccepted: 'INR',
  paymentAccepted: 'Cash, UPI',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantJsonLd) }}
        />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
