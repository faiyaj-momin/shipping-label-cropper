'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/meesho-label-cropper', label: 'Meesho Cropper' },
  { href: '/flipkart-label-cropper', label: 'Flipkart Cropper' },
  { href: '/thermal-4x6-guide', label: '4×6 Thermal Guide' },
  { href: '/about', label: 'About' },
] as const;

function normalizePathname(pathname: string | null): string {
  if (!pathname || pathname === '/') {
    return '/';
  }
  return pathname.replace(/\/+$/, '') || '/';
}

export function SiteHeader() {
  const currentPath = normalizePathname(usePathname());

  return (
    <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 transition-opacity hover:opacity-90"
        >
          <img
            src="/brand/croplabel-icon.png"
            alt=""
            width={36}
            height={36}
            className="h-8 w-8 shrink-0 sm:h-9 sm:w-9"
          />
          <img
            src="/brand/croplabel-logo-light.png"
            alt="CropLabel"
            width={165}
            height={36}
            className="h-6 w-auto sm:h-7"
          />
          <span className="sr-only">CropLabel — Crop. Customise. Ship.</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex flex-wrap items-center gap-1 sm:gap-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = currentPath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm',
                  isActive
                    ? 'bg-brand-navy text-white shadow-2xs'
                    : 'text-brand-navy/80 hover:bg-brand-teal-soft hover:text-brand-navy',
                ].join(' ')}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className="hidden items-center gap-1.5 rounded-full border border-brand-teal/35 bg-brand-teal-soft px-2.5 py-1 text-[11px] font-semibold text-brand-navy xl:inline-flex">
          <ShieldCheck className="h-3.5 w-3.5 text-brand-teal-dark" aria-hidden="true" />
          Zero PDF Uploads
        </p>
      </div>
    </header>
  );
}
