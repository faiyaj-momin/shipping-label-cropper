'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Scissors, ShieldCheck } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/meesho-label-cropper', label: 'Meesho Cropper' },
  { href: '/flipkart-label-cropper', label: 'Flipkart Cropper' },
  { href: '/thermal-4x6-guide', label: '4×6 Thermal Guide' },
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
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-85"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
            <Scissors className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-bold tracking-tight">LabelCropper</span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              4×6 Thermal PDF Tool
            </span>
          </span>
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
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
                ].join(' ')}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 xl:inline-flex">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Zero PDF Uploads
        </p>
      </div>
    </header>
  );
}
