'use client';

import { MapPin } from 'lucide-react';

const MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=Arihant+Resto,+Railway+Station+Road,+Opposite+BPCL+Pump,+Raibag,+Belagavi,+Karnataka+591317';

export default function HeroSection() {
  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
      aria-label="Hero"
    >
      {/* Background — layered gradient over a rich dark base */}
      <div className="absolute inset-0 bg-[#0a0c0f]">
        {/* Warm radial glow top-center */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(196,154,69,0.18) 0%, transparent 70%)',
          }}
        />
        {/* Subtle cross-hatch texture */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23C49A45' fill-opacity='0.18'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        {/* Bottom fade to page bg */}
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0a0c0f] to-transparent" />
      </div>

      {/* Decorative rings */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[700px] w-[700px] rounded-full border border-[#C49A45]/8" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[480px] w-[480px] rounded-full border border-[#C49A45]/12" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[260px] w-[260px] rounded-full border border-[#C49A45]/10" />

      {/* Content */}
      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 text-center pt-28 pb-20">

        {/* Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C49A45]/40 bg-[#C49A45]/10 px-4 py-1.5 mb-7 backdrop-blur-sm">
          <span className="flex h-2 w-2 rounded-full bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.8)]" />
          <span className="text-[11px] font-bold tracking-[0.22em] text-[#C49A45] uppercase">
            100% Pure Vegetarian
          </span>
        </div>

        {/* Heading */}
        <h1 className="text-4xl sm:text-5xl lg:text-[3.6rem] font-bold text-white leading-[1.12] tracking-tight">
          Experience the Taste of{' '}
          <span
            className="text-[#C49A45]"
            style={{ textShadow: '0 0 40px rgba(196,154,69,0.35)' }}
          >
            Pure Vegetarian
          </span>{' '}
          Delight
        </h1>

        {/* Divider */}
        <div className="mx-auto mt-6 mb-6 flex items-center justify-center gap-3">
          <div className="h-px w-16 bg-gradient-to-r from-transparent to-[#C49A45]/60" />
          <div className="h-1.5 w-1.5 rounded-full bg-[#C49A45]" />
          <div className="h-px w-16 bg-gradient-to-l from-transparent to-[#C49A45]/60" />
        </div>

        {/* Subheading */}
        <p className="text-base sm:text-lg text-white/60 max-w-2xl mx-auto leading-relaxed">
          Enjoy delicious food, authentic flavours and memorable family dining at{' '}
          <span className="text-white/80 font-medium">Arihant Resto, Raibag.</span>
        </p>

        {/* CTA Buttons */}
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <a
            href={MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-xl border border-[#C49A45]/40 bg-transparent px-7 py-3.5 text-sm font-semibold text-[#C49A45] hover:bg-[#C49A45]/10 hover:border-[#C49A45]/70 transition-all hover:-translate-y-0.5"
          >
            <MapPin className="h-4 w-4" /> Get Directions
          </a>
        </div>

        {/* Stats */}
        <div className="mt-16 grid grid-cols-3 gap-6 max-w-xs mx-auto">
          {[
            { value: '100%', label: 'Vegetarian' },
            { value: 'Fresh', label: 'Daily Prep' },
            { value: 'Family', label: 'Friendly' },
          ].map(s => (
            <div key={s.label} className="text-center">
              <p
                className="text-xl font-bold text-[#C49A45]"
                style={{ textShadow: '0 0 20px rgba(196,154,69,0.4)' }}
              >
                {s.value}
              </p>
              <p className="text-[11px] text-white/45 mt-0.5 tracking-wide">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
