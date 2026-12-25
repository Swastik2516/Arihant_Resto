import { Leaf, Flame, Users, ShoppingBag, Bike } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: Leaf,
    title: '100% Vegetarian',
    desc: 'Every dish on our menu is purely vegetarian — no exceptions.',
  },
  {
    icon: Flame,
    title: 'Freshly Prepared',
    desc: 'Meals cooked fresh daily with quality ingredients and authentic spices.',
  },
  {
    icon: Users,
    title: 'Family-Friendly Dining',
    desc: 'A warm, welcoming space perfect for families and all occasions.',
  },
  {
    icon: ShoppingBag,
    title: 'Online Food Ordering',
    desc: 'Browse our menu and place orders online from the comfort of your home.',
  },
  {
    icon: Bike,
    title: 'Home Delivery',
    desc: 'We deliver hot, fresh food right to your doorstep in Raibag.',
  },
];

export default function AboutSection() {
  return (
    <section id="about" className="py-20 bg-[#101418] relative overflow-hidden">
      {/* Subtle background accent */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 100% 50%, rgba(196,154,69,0.12) 0%, transparent 70%)',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-14 items-center">

          {/* Text column */}
          <div>
            <span className="inline-block text-[11px] font-bold tracking-[0.22em] text-[#C49A45] uppercase mb-3">
              About Us
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
              Raibag&apos;s Favourite<br />
              <span className="text-[#C49A45]">Pure Veg Restaurant</span>
            </h2>

            <div className="mt-5 flex items-center gap-2">
              <div className="h-px w-10 bg-[#C49A45]/50" />
              <div className="h-1.5 w-1.5 rounded-full bg-[#C49A45]" />
            </div>

            <p className="mt-5 text-white/60 leading-relaxed">
              Hotel Arihant is a pure vegetarian family restaurant located on Railway Station Road,
              Raibag, Belagavi. We are dedicated to serving delicious, freshly prepared vegetarian
              food in a clean, comfortable and family-friendly environment.
            </p>
            <p className="mt-3 text-white/60 leading-relaxed">
              From classic Indian curries to snacks and sweets, every item on our menu is crafted
              with care using fresh ingredients and authentic recipes. We believe great food brings
              families together — and that is exactly what we offer at Hotel Arihant.
            </p>

            {/* Trust badges */}
            <div className="mt-8 flex flex-wrap gap-3">
              {['Pure Veg', 'Family Dining', 'Online Orders', 'Home Delivery'].map(badge => (
                <span
                  key={badge}
                  className="rounded-full border border-[#C49A45]/30 bg-[#C49A45]/8 px-4 py-1.5 text-xs font-semibold text-[#C49A45]"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>

          {/* Highlights grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-white/8 bg-white/4 p-5 hover:border-[#C49A45]/40 hover:bg-white/6 transition-all duration-200 group"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C49A45]/15 mb-3 group-hover:bg-[#C49A45]/25 transition-colors">
                  <Icon className="h-5 w-5 text-[#C49A45]" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">{title}</h3>
                <p className="text-xs text-white/50 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
