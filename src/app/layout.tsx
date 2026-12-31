import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { OG_IMAGE_PATH, SITE_NAME, SITE_TAGLINE, SITE_URL } from '@/lib/seo';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#0A1445',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  manifest: '/manifest.webmanifest',
  title: {
    default: `${SITE_NAME} — Meesho & Flipkart 4×6 Thermal Label Cropper`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'Crop. Customise. Ship. Free 100% client-side tool to crop Meesho and Flipkart A4 shipping labels into vector-sharp 4×6 thermal PDFs with Multi-SKU sorting and regional rating footers.',
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    images: [
      {
        url: OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: [OG_IMAGE_PATH],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-brand-surface text-brand-navy antialiased">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="mt-8 border-t border-[#16235E] bg-brand-navy text-white">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-6 px-4 py-8 text-xs sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <div className="flex flex-col items-start gap-2.5">
              <Link
                href="/"
                className="inline-flex items-center gap-3 transition-opacity hover:opacity-90"
              >
                <img
                  src="/brand/croplabel-icon.png"
                  alt=""
                  width={44}
                  height={44}
                  className="h-10 w-10 shrink-0 rounded-lg bg-white p-1 shadow-2xs sm:h-11 sm:w-11"
                />
                <span className="flex flex-col items-start">
                  <img
                    src="/brand/croplabel-logo-tagline-dark.png"
                    alt="CropLabel"
                    width={165}
                    height={36}
                    className="h-6 w-auto sm:h-7"
                  />
                  <span className="mt-1 text-[11px] font-medium tracking-[0.16em] text-slate-200">
                    Crop. Customise. Ship.
                  </span>
                </span>
              </Link>
              <div className="flex flex-wrap items-center gap-2 text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-teal/40 bg-brand-teal/15 px-2.5 py-0.5 font-semibold text-[#7DF0F0]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  100% Client-Side • Zero PDF Uploads
                </span>
                <span>All shipping labels stay inside your browser memory.</span>
              </div>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 text-slate-200">
              <Link href="/" className="font-medium transition-colors hover:text-[#5CE8E8]">
                Home
              </Link>
              <Link
                href="/meesho-label-cropper"
                className="font-medium transition-colors hover:text-[#5CE8E8]"
              >
                Meesho Cropper
              </Link>
              <Link
                href="/flipkart-label-cropper"
                className="font-medium transition-colors hover:text-[#5CE8E8]"
              >
                Flipkart Cropper
              </Link>
              <Link
                href="/thermal-4x6-guide"
                className="font-medium transition-colors hover:text-[#5CE8E8]"
              >
                4×6 Guide
              </Link>
              <Link
                href="/about"
                className="font-medium transition-colors hover:text-[#5CE8E8]"
              >
                About
              </Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
