import Link from 'next/link';
import {
  ArrowRight,
  Code2,
  Cpu,
  Github,
  Globe,
  Layers,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { JsonLdScript } from '@/components/SeoContentSection';
import { buildCanonicalUrl, buildPageMetadata, SITE_NAME } from '@/lib/seo';

const PAGE_TITLE = 'About the Developer — Md Faiyaj Momin';
const PAGE_DESCRIPTION =
  'Meet Md Faiyaj Momin, creator of CropLabel — a 100% client-side Meesho & Flipkart 4×6 thermal shipping label cropper built for fast, private Indian ecommerce packing desks.';

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/about',
  keywords: [
    'md faiyaj momin',
    'croplabel developer',
    'meesho flipkart label cropper creator',
    'privacy first ecommerce tool india',
  ],
});

const WHY_BUILT_CARDS = [
  {
    icon: ShieldCheck,
    title: 'Zero Server Uploads',
    description:
      'Shipping labels carry customer names, phone numbers, addresses, and GST invoices. CropLabel processes every PDF locally inside browser memory so sensitive seller data never leaves your PC.',
  },
  {
    icon: Layers,
    title: 'Built for Real Packing Desks',
    description:
      'Complex Multi-SKU orders sort cleanly to the top of the queue, single-SKU runs batch alphabetically, and courier/COD filters help dispatch teams pack without guesswork.',
  },
  {
    icon: Globe,
    title: '12 Indian State Languages',
    description:
      'Automatic buyer state detection prints respectful localized thank-you and 5-star review cards using matching regional Noto Sans scripts—helping small businesses grow organically.',
  },
];

const TECH_STACK = [
  {
    name: 'Next.js 15 (Static Export)',
    role: 'Zero-backend App Router architecture for instant page loads and edge caching.',
  },
  {
    name: 'TypeScript',
    role: 'Strict end-to-end typing across PDF parsing, SKU sorting, and label geometry.',
  },
  {
    name: 'PDF.js & pdf-lib',
    role: 'Client-side text coordinate parsing plus vector-sharp PDF embedding at 288 × 432 pt.',
  },
  {
    name: 'HTML5 Canvas',
    role: '300 DPI thermal-crisp B&W and color regional rating footer rendering.',
  },
  {
    name: 'Tailwind CSS v4',
    role: 'Clean Navy (#0A1445) and Teal (#00A8A8) studio interface built for daily use.',
  },
  {
    name: 'Vitest + Testing Library',
    role: 'Automated test coverage across parsers, sorters, filenames, and workspace flows.',
  },
];

export default function AboutPage() {
  const aboutUrl = buildCanonicalUrl('/about');
  const developerSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: `${PAGE_TITLE} | ${SITE_NAME}`,
    description: PAGE_DESCRIPTION,
    url: aboutUrl,
    mainEntity: {
      '@type': 'Person',
      name: 'Md Faiyaj Momin',
      jobTitle: 'Full-Stack & E-Commerce Tool Builder',
      email: 'mailto:ansari036m@outlook.com',
      image: buildCanonicalUrl('/brand/developer-faiyaj.webp'),
      sameAs: ['https://github.com/faiyaj-momin'],
    },
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <JsonLdScript data={developerSchema} />

      {/* Developer Profile Hero */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
        <div className="grid grid-cols-1 items-center gap-8 p-6 sm:p-8 lg:grid-cols-[310px_minmax(0,1fr)] lg:p-10">
          {/* Preserves exact 3:4 aspect ratio so hand-drawn doodles around all edges stay crisp */}
          <div className="mx-auto w-full max-w-[300px] overflow-hidden rounded-2xl border-2 border-brand-teal/40 bg-brand-navy p-2 shadow-md">
            <img
              src="/brand/developer-faiyaj.webp"
              alt="Md Faiyaj Momin — Learning, Building, Growing"
              width={720}
              height={960}
              className="aspect-[3/4] w-full rounded-xl object-cover"
            />
            <div className="mt-2 flex items-center justify-between px-2 pb-0.5 text-[11px] font-medium text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-brand-teal" aria-hidden="true" />
                Learning · Building · Growing
              </span>
              <span className="text-[#7DF0F0]">CropLabel</span>
            </div>
          </div>

          <div className="space-y-5">
            <div className="space-y-2.5">
              <p className="inline-flex items-center gap-1.5 rounded-full border border-brand-teal/35 bg-brand-teal-soft px-3 py-1 text-xs font-semibold text-brand-navy">
                <Sparkles className="h-3.5 w-3.5 text-brand-teal-dark" aria-hidden="true" />
                Developer &amp; Creator · {SITE_NAME}
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">
                Md Faiyaj Momin
              </h1>
              <p className="text-sm font-semibold text-brand-teal-dark sm:text-base">
                Full-Stack &amp; E-Commerce Tool Builder
              </p>
            </div>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Hi! I&apos;m Faiyaj — guided by a simple mindset:{' '}
              <strong className="font-semibold text-brand-navy">
                slow life, big dreams, and continuous building
              </strong>
              . I built <strong className="font-semibold text-brand-navy">CropLabel</strong>{' '}
              (<em>Crop. Customise. Ship.</em>) to give Indian Meesho and Flipkart sellers a fast,
              clutter-free thermal label workflow that respects customer privacy and runs 100%
              inside the browser.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="https://github.com/faiyaj-momin"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-navy-hover"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                GitHub Profile
              </a>

              <a
                href="mailto:ansari036m@outlook.com"
                className="inline-flex items-center gap-2 rounded-xl border border-brand-teal/50 bg-brand-teal-soft px-4 py-2.5 text-sm font-semibold text-brand-navy shadow-xs transition-colors hover:border-brand-teal hover:bg-brand-teal/15"
              >
                <Mail className="h-4 w-4 text-brand-teal-dark" aria-hidden="true" />
                ansari036m@outlook.com
              </a>

              <a
                href="https://github.com/faiyaj-momin/shipping-label-cropper"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-brand-navy shadow-xs transition-colors hover:border-brand-teal"
              >
                <Code2 className="h-4 w-4 text-brand-teal-dark" aria-hidden="true" />
                Source Repo
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Why CropLabel Exists */}
      <section aria-labelledby="about-why-heading" className="space-y-4">
        <div className="max-w-2xl">
          <h2
            id="about-why-heading"
            className="text-xl font-bold tracking-tight text-brand-navy sm:text-2xl"
          >
            Why I Built CropLabel
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Designed directly around everyday bottlenecks on Indian ecommerce dispatch desks.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {WHY_BUILT_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal-dark">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-sm font-bold text-brand-navy">{card.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {card.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Privacy-First Tech Stack */}
      <section
        aria-labelledby="about-stack-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-navy text-white">
            <Cpu className="h-5 w-5 text-[#4CE5E5]" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="about-stack-heading"
              className="text-xl font-bold tracking-tight text-brand-navy sm:text-2xl"
            >
              Privacy-First Tech Stack
            </h2>
            <p className="text-xs text-slate-600 sm:text-sm">
              100% browser execution — no file storage, no accounts, and no server PDF round-trips.
            </p>
          </div>
        </div>

        <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TECH_STACK.map((item) => (
            <li
              key={item.name}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <p className="text-sm font-bold text-brand-navy">{item.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.role}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Bottom CTA Strip */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#16235E] bg-brand-navy p-6 text-white sm:flex-row sm:items-center sm:p-7">
        <div>
          <h2 className="text-lg font-bold">Ready to crop your next dispatch batch?</h2>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            Open the combined workspace or jump straight to your marketplace cropper.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-teal-dark"
          >
            Open CropLabel
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/meesho-label-cropper"
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
          >
            Meesho Cropper
          </Link>
          <Link
            href="/flipkart-label-cropper"
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
          >
            Flipkart Cropper
          </Link>
        </div>
      </section>
    </div>
  );
}
