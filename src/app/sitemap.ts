import type { MetadataRoute } from 'next';
import { buildCanonicalUrl } from '@/lib/seo';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return [
    {
      url: buildCanonicalUrl('/'),
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: buildCanonicalUrl('/meesho-label-cropper'),
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: buildCanonicalUrl('/flipkart-label-cropper'),
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: buildCanonicalUrl('/thermal-4x6-guide'),
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: buildCanonicalUrl('/about'),
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ];
}
