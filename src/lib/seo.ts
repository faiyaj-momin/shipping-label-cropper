import type { Metadata } from 'next';

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://croplabel.vercel.app'
).replace(/\/+$/, '');

export const SITE_NAME = 'CropLabel';
export const SITE_TAGLINE = 'Crop. Customise. Ship.';
export const OG_IMAGE_PATH = '/brand/og-banner-dark.png';

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  keywords: string[];
}

export interface SoftwareApplicationJsonLdInput {
  name: string;
  description: string;
  path: string;
  featureList: string[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

function normalizePath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}

export function buildCanonicalUrl(path: string): string {
  return `${SITE_URL}${normalizePath(path)}`;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
}: PageMetadataInput): Metadata {
  const url = buildCanonicalUrl(path);
  const ogImageUrl = `${SITE_URL}${OG_IMAGE_PATH}`;

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: 'website',
      url,
      title,
      description,
      siteName: SITE_NAME,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export function buildSoftwareApplicationJsonLd({
  name,
  description,
  path,
  featureList,
}: SoftwareApplicationJsonLdInput) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name,
    description,
    url: buildCanonicalUrl(path),
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any (Web Browser)',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
    },
    featureList,
  };
}

export function buildFaqJsonLd(faqs: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
