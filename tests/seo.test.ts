import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  OG_IMAGE_PATH,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
  buildFaqJsonLd,
  buildPageMetadata,
  buildSoftwareApplicationJsonLd,
  safeJsonLdStringify,
} from '@/lib/seo';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('seo helpers', () => {
  it('exposes a SITE_URL without a trailing slash', () => {
    expect(SITE_URL).toMatch(/^https?:\/\//);
    expect(SITE_URL.endsWith('/')).toBe(false);
  });

  it('builds canonical, Open Graph, and Twitter metadata for a route', () => {
    const metadata = buildPageMetadata({
      title: 'Meesho 4×6 Thermal Label Cropper',
      description: 'Crop Meesho A4 shipping labels to 4×6 thermal format in your browser.',
      path: '/meesho-label-cropper',
      keywords: ['meesho label cropper', '4x6 thermal label'],
    });

    const expectedUrl = `${SITE_URL}/meesho-label-cropper/`;
    const expectedOgImage = `${SITE_URL}${OG_IMAGE_PATH}`;

    expect(metadata.title).toBe('Meesho 4×6 Thermal Label Cropper');
    expect(metadata.description).toBe(
      'Crop Meesho A4 shipping labels to 4×6 thermal format in your browser.'
    );
    expect(metadata.keywords).toEqual(['meesho label cropper', '4x6 thermal label']);
    expect(metadata.alternates).toEqual({ canonical: expectedUrl });
    expect(metadata.openGraph).toEqual({
      type: 'website',
      url: expectedUrl,
      title: 'Meesho 4×6 Thermal Label Cropper',
      description: 'Crop Meesho A4 shipping labels to 4×6 thermal format in your browser.',
      siteName: SITE_NAME,
      images: [
        {
          url: expectedOgImage,
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
        },
      ],
    });
    expect(metadata.twitter).toEqual({
      card: 'summary_large_image',
      title: 'Meesho 4×6 Thermal Label Cropper',
      description: 'Crop Meesho A4 shipping labels to 4×6 thermal format in your browser.',
      images: [expectedOgImage],
    });
  });

  it('normalizes paths without a leading slash when building canonical URLs', () => {
    const metadata = buildPageMetadata({
      title: 'Guide',
      description: 'Thermal guide',
      path: 'thermal-4x6-guide',
      keywords: ['4x6 guide'],
    });

    expect(metadata.alternates?.canonical).toBe(`${SITE_URL}/thermal-4x6-guide/`);
    expect(metadata.openGraph?.url).toBe(`${SITE_URL}/thermal-4x6-guide/`);
  });

  it('builds a valid SoftwareApplication JSON-LD payload', () => {
    const features = [
      '100% client-side PDF cropping with zero uploads',
      'Vector-sharp 4×6 thermal barcode preservation',
      'Multi-SKU first priority sorting',
    ];

    const jsonLd = buildSoftwareApplicationJsonLd({
      name: 'CropLabel',
      description: 'Free browser-based Meesho and Flipkart 4×6 thermal label cropper.',
      path: '/',
      featureList: features,
    });

    expect(jsonLd).toEqual({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'CropLabel',
      description: 'Free browser-based Meesho and Flipkart 4×6 thermal label cropper.',
      url: `${SITE_URL}/`,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (Web Browser)',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
      },
      featureList: features,
    });
  });

  it('builds a valid FAQPage JSON-LD payload', () => {
    const faqs = [
      {
        question: 'Are my shipping label PDFs uploaded to a server?',
        answer: 'No. Every PDF is parsed and cropped locally in your browser.',
      },
      {
        question: 'Does cropping blur the barcode?',
        answer: 'No. Original PDF vector content is preserved without rasterizing.',
      },
    ];

    const jsonLd = buildFaqJsonLd(faqs);

    expect(jsonLd).toEqual({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Are my shipping label PDFs uploaded to a server?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. Every PDF is parsed and cropped locally in your browser.',
          },
        },
        {
          '@type': 'Question',
          name: 'Does cropping blur the barcode?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. Original PDF vector content is preserved without rasterizing.',
          },
        },
      ],
    });
  });

  it('escapes angle brackets when serializing JSON-LD payloads', () => {
    const serialized = safeJsonLdStringify({ text: '</script><script>alert(1)</script>' });
    expect(serialized).not.toContain('</script>');
    expect(serialized).toContain('\\u003c/script>');
  });

  it('strips trailing slashes from NEXT_PUBLIC_SITE_URL when constructing SITE_URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com///');
    const mod = await import('@/lib/seo');
    expect(mod.SITE_URL).toBe('https://example.com');
  });
});

describe('sitemap and robots routes', () => {
  it('lists all five static routes in sitemap.xml', () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toEqual([
      `${SITE_URL}/`,
      `${SITE_URL}/meesho-label-cropper/`,
      `${SITE_URL}/flipkart-label-cropper/`,
      `${SITE_URL}/thermal-4x6-guide/`,
      `${SITE_URL}/about/`,
    ]);
    for (const entry of entries) {
      expect(entry.lastModified).toBeInstanceOf(Date);
    }
  });

  it('points robots.txt to the canonical sitemap URL', () => {
    const result = robots();

    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(result.rules).toEqual({
      userAgent: '*',
      allow: '/',
    });
  });
});
