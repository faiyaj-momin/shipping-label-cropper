import Link from 'next/link';
import { ArrowRight, CheckCircle2, Globe, HelpCircle } from 'lucide-react';
import {
  buildFaqJsonLd,
  buildSoftwareApplicationJsonLd,
  safeJsonLdStringify,
  type FaqItem,
  type SoftwareApplicationJsonLdInput,
} from '@/lib/seo';
import { getAllLanguages } from '@/lib/stateLanguage';
import type { LanguageCode } from '@/types/label';

export interface SeoStep {
  title: string;
  description: string;
}

export interface SeoHighlight {
  title: string;
  description: string;
}

export interface SeoRelatedLink {
  href: string;
  label: string;
  description: string;
}

export interface SeoContentSectionProps {
  howToHeading: string;
  howToIntro: string;
  steps: SeoStep[];
  highlights?: SeoHighlight[];
  highlightsHeading?: string;
  languagesHeading?: string;
  showLanguagesGrid?: boolean;
  faqsHeading?: string;
  faqs: FaqItem[];
  softwareAppJsonLd?: SoftwareApplicationJsonLdInput;
  relatedLinks?: SeoRelatedLink[];
}

const LANGUAGE_REGIONS: Record<LanguageCode, string> = {
  en: 'Pan-India fallback, Goa, North-East states, Chandigarh, J&K, Ladakh & UTs',
  bn: 'West Bengal, Tripura',
  hi: 'UP, Bihar, MP, Rajasthan, Haryana, Delhi, Jharkhand, Chhattisgarh, UK, HP',
  ta: 'Tamil Nadu, Puducherry',
  te: 'Andhra Pradesh, Telangana',
  mr: 'Maharashtra',
  or: 'Odisha',
  gu: 'Gujarat',
  kn: 'Karnataka',
  ml: 'Kerala',
  pa: 'Punjab',
  as: 'Assam',
};

export function JsonLdScript({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(data) }}
    />
  );
}

export function SeoContentSection({
  howToHeading,
  howToIntro,
  steps,
  highlights,
  highlightsHeading = 'Built for Indian Marketplace Packing Desks',
  languagesHeading = '12 Supported Indian State Languages',
  showLanguagesGrid = true,
  faqsHeading = 'Frequently Asked Questions',
  faqs,
  softwareAppJsonLd,
  relatedLinks,
}: SeoContentSectionProps) {
  const languages = showLanguagesGrid ? getAllLanguages() : [];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      {softwareAppJsonLd && (
        <JsonLdScript data={buildSoftwareApplicationJsonLd(softwareAppJsonLd)} />
      )}
      {faqs.length > 0 && <JsonLdScript data={buildFaqJsonLd(faqs)} />}

      {/* How-To Steps */}
      <section
        aria-labelledby="seo-howto-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="max-w-3xl">
          <h2
            id="seo-howto-heading"
            className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
          >
            {howToHeading}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{howToIntro}</p>
        </div>

        <ol className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-navy text-xs font-bold text-white">
                {index + 1}
              </span>
              <h3 className="mt-3 text-sm font-bold text-brand-navy">{step.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Optional Platform Highlights */}
      {highlights && highlights.length > 0 && (
        <section
          aria-labelledby="seo-highlights-heading"
          className="space-y-4"
        >
          <h2
            id="seo-highlights-heading"
            className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
          >
            {highlightsHeading}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {highlights.map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-brand-teal-dark"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Supported Indian State Languages */}
      {showLanguagesGrid && languages.length > 0 && (
        <section
          aria-labelledby="seo-languages-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-navy">
              <Globe className="h-5 w-5 text-brand-teal-dark" aria-hidden="true" />
            </span>
            <div className="max-w-3xl">
              <h2
                id="seo-languages-heading"
                className="text-xl font-bold tracking-tight text-brand-navy sm:text-2xl"
              >
                {languagesHeading}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                When Auto Language Mode is enabled, CropLabel detects each buyer&apos;s
                delivery state from the shipping address or ISO <code className="rounded bg-slate-100 px-1 py-0.5 text-xs font-semibold text-brand-navy">IN-XX</code>{' '}
                code and prints a localized thank-you and 5-star review card using matching Noto
                Sans regional fonts.
              </p>
            </div>
          </div>

          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {languages.map((lang) => (
              <li
                key={lang.code}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{lang.label}</span>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 border border-slate-200">
                    {lang.code}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-snug text-slate-600">
                  {LANGUAGE_REGIONS[lang.code]}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* FAQ Section */}
      {faqs.length > 0 && (
        <section
          aria-labelledby="seo-faq-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex items-center gap-2.5">
            <HelpCircle className="h-5 w-5 text-slate-900" aria-hidden="true" />
            <h2
              id="seo-faq-heading"
              className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
            >
              {faqsHeading}
            </h2>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {faqs.map((faq) => (
              <article
                key={faq.question}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <h3 className="text-sm font-bold text-slate-900">{faq.question}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{faq.answer}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Related Guides & Tools */}
      {relatedLinks && relatedLinks.length > 0 && (
        <section aria-labelledby="seo-related-heading" className="space-y-3">
          <h2
            id="seo-related-heading"
            className="text-sm font-bold uppercase tracking-wide text-slate-500"
          >
            More Seller Tools &amp; Guides
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {relatedLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-colors hover:border-brand-teal"
              >
                <div className="min-w-0">
                  <span className="block text-sm font-bold text-brand-navy group-hover:underline">
                    {link.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-600">
                    {link.description}
                  </span>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-teal-dark"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
