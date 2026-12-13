import Image from 'next/image';
import Link from 'next/link';
import { Phone, MapPin, UtensilsCrossed, UserRound, UserPlus, ShieldCheck } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#FAF7F0] flex flex-col">
      {/* Hero */}
      <section className="flex flex-col items-center justify-center px-4 py-12 text-center bg-[#101418]">
        <div className="relative h-24 w-24 overflow-hidden rounded-full bg-[#EAE6DC] mb-4">
          <Image src="/arihant-logo.png" alt="Arihant Resto" fill sizes="96px" className="object-cover" priority />
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#C49A45] tracking-wide">ARIHANT RESTO</h1>
        <p className="mt-2 text-[#FAF7F0]/70 text-base sm:text-lg">Pure Veg Family Restaurant</p>
        <p className="mt-3 text-[#FAF7F0]/50 text-sm max-w-md">
          Railway Station Road, Opposite BPCL Pump, Raibag, Belagavi, Karnataka – 591317
        </p>

        {/* CTA Buttons */}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/customer/register"
            className="flex items-center gap-2 rounded-xl bg-[#C49A45] px-5 py-3 text-sm font-semibold text-white hover:bg-[#a07a2e] transition-colors"
          >
            <UserPlus className="h-4 w-4" /> Register
          </Link>
          <Link
            href="/customer/login"
            className="flex items-center gap-2 rounded-xl bg-white border border-[#C49A45] px-5 py-3 text-sm font-semibold text-[#C49A45] hover:bg-[#F4EBDD] transition-colors"
          >
            <UserRound className="h-4 w-4" /> Customer Login
          </Link>
          <Link
            href="/customer/menu"
            className="flex items-center gap-2 rounded-xl bg-[#1a2230] px-5 py-3 text-sm font-semibold text-white hover:bg-[#243040] transition-colors"
          >
            <UtensilsCrossed className="h-4 w-4" /> Order Food
          </Link>
        </div>
      </section>

      {/* Info Cards */}
      <section className="flex flex-wrap justify-center gap-4 px-4 py-10">
        <a
          href="tel:+919986593284"
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm hover:border-[#C49A45] transition-colors"
        >
          <Phone className="h-5 w-5 text-[#C49A45]" />
          <div>
            <p className="text-xs text-slate-500">Call Now</p>
            <p className="text-sm font-semibold text-[#101418]">+91 99865 93284</p>
          </div>
        </a>

        <a
          href="https://www.google.com/maps/search/?api=1&query=Arihant+Resto,+Railway+Station+Road,+Opposite+BPCL+Pump,+Raibag,+Belagavi,+Karnataka+591317"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm hover:border-[#C49A45] transition-colors"
        >
          <MapPin className="h-5 w-5 text-[#C49A45]" />
          <div>
            <p className="text-xs text-slate-500">Get Directions</p>
            <p className="text-sm font-semibold text-[#101418]">Raibag, Belagavi</p>
          </div>
        </a>

        <a
          href="https://www.instagram.com/arihantresto_108/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm hover:border-[#C49A45] transition-colors"
        >
          <svg className="h-5 w-5 text-[#C49A45]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
          </svg>
          <div>
            <p className="text-xs text-slate-500">Follow Us</p>
            <p className="text-sm font-semibold text-[#101418]">@arihantresto_108</p>
          </div>
        </a>
      </section>

      {/* Staff Login */}
      <div className="flex justify-center pb-10">
        <Link
          href="/login"
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-[#C49A45] transition-colors"
        >
          <ShieldCheck className="h-4 w-4" /> Staff Login
        </Link>
      </div>
    </main>
  );
}
