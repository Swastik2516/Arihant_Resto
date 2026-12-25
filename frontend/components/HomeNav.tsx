'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Menu, X, ShieldCheck, UserRound, UserPlus } from 'lucide-react';

const NAV_LINKS = [
  { label: 'Home',     href: '#home' },
  { label: 'About Us', href: '#about' },
  { label: 'Contact',  href: '#contact' },
];

export default function HomeNav() {
  const [open,     setOpen]     = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  function go(href: string) {
    setOpen(false);
    if (!href.startsWith('#')) return;
    const el = document.getElementById(href.slice(1));
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled ? 'bg-[#101418]/96 backdrop-blur-md shadow-xl shadow-black/40' : 'bg-gradient-to-b from-black/70 to-transparent'}`}>
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8" aria-label="Main navigation">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="Hotel Arihant – Home">
          <div className="relative h-9 w-9 overflow-hidden rounded-full ring-2 ring-[#C49A45]/70 shrink-0">
            <Image src="/arihant-logo.png" alt="Hotel Arihant logo" fill sizes="36px" className="object-cover" priority />
          </div>
          <div className="hidden sm:block leading-none">
            <p className="text-[13px] font-bold tracking-[0.18em] text-[#C49A45] uppercase">Hotel Arihant</p>
            <p className="text-[10px] text-white/45 mt-0.5">Pure Veg Family Restaurant</p>
          </div>
        </Link>

        {/* Desktop links */}
        <ul className="hidden lg:flex items-center gap-0.5" role="list">
          {NAV_LINKS.map(l => (
            <li key={l.label}>
              <button onClick={() => go(l.href)}
                className="px-3.5 py-2 text-[13px] font-medium text-white/75 hover:text-[#C49A45] rounded-lg hover:bg-white/5 transition-colors">
                {l.label}
              </button>
            </li>
          ))}
        </ul>

        {/* Desktop auth */}
        <div className="hidden lg:flex items-center gap-2">
          <Link href="/customer/login"
            className="flex items-center gap-1.5 rounded-lg border border-white/20 px-3.5 py-2 text-[13px] font-semibold text-white/75 hover:text-white hover:bg-white/8 transition-colors">
            <UserRound className="h-3.5 w-3.5" /> Login
          </Link>
          <Link href="/customer/register"
            className="flex items-center gap-1.5 rounded-lg border border-[#C49A45]/50 px-3.5 py-2 text-[13px] font-semibold text-[#C49A45] hover:bg-[#C49A45]/10 transition-colors">
            <UserPlus className="h-3.5 w-3.5" /> Register
          </Link>
          <Link href="/login"
            className="flex items-center gap-1.5 rounded-lg bg-[#C49A45] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#a07a2e] transition-colors shadow-md shadow-[#C49A45]/20">
            <ShieldCheck className="h-3.5 w-3.5" /> Staff Login
          </Link>
        </div>

        {/* Mobile toggle */}
        <button className="lg:hidden p-2 text-white/80 hover:text-[#C49A45] transition-colors"
          onClick={() => setOpen(o => !o)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden border-t border-white/10 bg-[#101418]/98 backdrop-blur-md px-4 pb-5 pt-2">
          <ul className="space-y-0.5 mb-4" role="list">
            {NAV_LINKS.map(l => (
              <li key={l.label}>
                <button onClick={() => go(l.href)}
                  className="w-full text-left px-3 py-2.5 text-sm font-medium text-white/75 hover:text-[#C49A45] hover:bg-white/5 rounded-lg transition-colors">
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2 border-t border-white/10 pt-4">
            <Link href="/customer/login" onClick={() => setOpen(false)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-white/20 py-2.5 text-sm font-semibold text-white/75 hover:text-white hover:bg-white/8 transition-colors">
              <UserRound className="h-4 w-4" /> Login
            </Link>
            <Link href="/customer/register" onClick={() => setOpen(false)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-[#C49A45]/50 py-2.5 text-sm font-semibold text-[#C49A45] hover:bg-[#C49A45]/10 transition-colors">
              <UserPlus className="h-4 w-4" /> Register
            </Link>
            <Link href="/login" onClick={() => setOpen(false)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#C49A45] py-2.5 text-sm font-semibold text-white hover:bg-[#a07a2e] transition-colors">
              <ShieldCheck className="h-4 w-4" /> Staff
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
