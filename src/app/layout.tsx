import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SITE_NAME, SITE_URL } from '@/lib/seo';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: 'Meesho & Flipkart 4×6 Thermal Label Cropper',
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'Free, 100% client-side tool to crop Meesho and Flipkart A4 shipping labels into vector-sharp 4×6 inch thermal PDFs with Multi-SKU sorting and regional language rating footers.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="mt-8 border-t border-slate-200 bg-white">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                100% Client-Side • Zero PDF Uploads
              </span>
              <span className="text-slate-300" aria-hidden="true">
                |
              </span>
              <span>All shipping labels stay inside your browser memory.</span>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4">
              <Link href="/" className="font-medium hover:text-slate-900">
                Home
              </Link>
              <Link
                href="/meesho-label-cropper"
                className="font-medium hover:text-slate-900"
              >
                Meesho Cropper
              </Link>
              <Link
                href="/flipkart-label-cropper"
                className="font-medium hover:text-slate-900"
              >
                Flipkart Cropper
              </Link>
              <Link
                href="/thermal-4x6-guide"
                className="font-medium hover:text-slate-900"
              >
                4×6 Guide
              </Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
