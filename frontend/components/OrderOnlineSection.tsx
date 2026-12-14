import Link from 'next/link';
import { ShoppingBag, UserPlus, MapPin, CreditCard, Bike } from 'lucide-react';

const STEPS = [
  {
    icon: UserPlus,
    step: '01',
    title: 'Register / Login',
    desc: 'Create a free account or log in to get started.',
  },
  {
    icon: ShoppingBag,
    step: '02',
    title: 'Browse & Add to Cart',
    desc: 'Explore our menu and add your favourite items.',
  },
  {
    icon: MapPin,
    step: '03',
    title: 'Enter Delivery Address',
    desc: 'Share your location or enter your address manually.',
  },
  {
    icon: CreditCard,
    step: '04',
    title: 'Choose Payment',
    desc: 'Pay by cash on delivery, UPI or at the restaurant.',
  },
  {
    icon: Bike,
    step: '05',
    title: 'Track Your Order',
    desc: 'Receive confirmation and track your order status.',
  },
];

export default function OrderOnlineSection() {
  return (
    <section id="order" className="py-20 bg-[#FAF7F0]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center mb-12">
          <span className="inline-block text-[11px] font-bold tracking-[0.22em] text-[#C49A45] uppercase mb-3">
            Online Ordering
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#101418]">
            Order Food in 5 Easy Steps
          </h2>
          <p className="mt-3 text-slate-500 max-w-xl mx-auto text-sm">
            Fresh vegetarian food delivered to your door or ready for pickup — your choice.
          </p>
          <div className="mt-5 mx-auto flex items-center justify-center gap-2">
            <div className="h-px w-10 bg-[#C49A45]/40" />
            <div className="h-1.5 w-1.5 rounded-full bg-[#C49A45]" />
            <div className="h-px w-10 bg-[#C49A45]/40" />
          </div>
        </div>

        {/* Steps */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {STEPS.map(({ icon: Icon, step, title, desc }) => (
            <div
              key={step}
              className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-[#C49A45]/50 hover:shadow-md transition-all text-center group"
            >
              {/* Step badge */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#C49A45] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm shadow-[#C49A45]/30">
                {step}
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C49A45]/10 mx-auto mb-3 mt-2 group-hover:bg-[#C49A45]/20 transition-colors">
                <Icon className="h-5 w-5 text-[#C49A45]" />
              </div>
              <h3 className="text-sm font-semibold text-[#101418] mb-1">{title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link
            href="/customer/register"
            className="rounded-xl bg-[#C49A45] px-7 py-3 text-sm font-semibold text-white hover:bg-[#a07a2e] transition-colors shadow-lg shadow-[#C49A45]/20"
          >
            Start Ordering Now
          </Link>
          <Link
            href="/customer/login"
            className="rounded-xl border border-[#C49A45]/50 px-7 py-3 text-sm font-semibold text-[#C49A45] hover:bg-[#C49A45]/8 transition-colors"
          >
            Already have an account? Login
          </Link>
        </div>
      </div>
    </section>
  );
}
