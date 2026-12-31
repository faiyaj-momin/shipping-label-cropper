import { describe, expect, it } from 'vitest';
import {
  buildLabelDownloadFileName,
  buildPicklistDownloadFileName,
  formatIstDate,
  resolveDownloadPlatformSlug,
} from '@/lib/downloadFilename';

describe('downloadFilename', () => {
  it('formats YYYY-MM-DD strictly in IST (Asia/Kolkata, UTC+05:30)', () => {
    // 18:25 UTC on Dec 31 = 23:55 IST on Dec 31
    expect(formatIstDate(new Date('2026-12-31T18:25:00Z'))).toBe('2026-12-31');
    // 18:35 UTC on Dec 31 = 00:05 IST on Jan 1
    expect(formatIstDate(new Date('2026-12-31T18:35:00Z'))).toBe('2027-01-01');
  });

  it('resolves platform slugs for single, mixed, and unknown batches', () => {
    expect(resolveDownloadPlatformSlug([{ platform: 'meesho' }])).toBe('meesho');
    expect(resolveDownloadPlatformSlug([{ platform: 'flipkart' }])).toBe('flipkart');
    expect(
      resolveDownloadPlatformSlug([{ platform: 'meesho' }, { platform: 'flipkart' }])
    ).toBe('meesho-flipkart');
    expect(resolveDownloadPlatformSlug([{ platform: 'unknown' }], 'flipkart')).toBe(
      'flipkart'
    );
    expect(resolveDownloadPlatformSlug([{ platform: 'unknown' }], 'all')).toBe('labels');
  });

  it('builds label PDF names for 4x6, 4x4, and a4-4up paper sizes', () => {
    const fixedDate = new Date('2026-12-31T12:30:00Z'); // 18:00 IST

    expect(
      buildLabelDownloadFileName({
        labels: [{ platform: 'meesho' }],
        paperSize: '4x6',
        date: fixedDate,
      })
    ).toBe('croplabel_meesho_2026-12-31.pdf');

    expect(
      buildLabelDownloadFileName({
        labels: [{ platform: 'meesho' }],
        paperSize: '4x4',
        date: fixedDate,
      })
    ).toBe('croplabel_meesho_4x4_2026-12-31.pdf');

    expect(
      buildLabelDownloadFileName({
        labels: [{ platform: 'flipkart' }],
        paperSize: 'a4-4up',
        date: fixedDate,
      })
    ).toBe('croplabel_flipkart_a4-4up_2026-12-31.pdf');

    expect(
      buildLabelDownloadFileName({
        labels: [{ platform: 'meesho' }, { platform: 'flipkart' }],
        paperSize: '4x6',
        date: fixedDate,
      })
    ).toBe('croplabel_meesho-flipkart_2026-12-31.pdf');
  });

  it('builds picklist PDF names using croplabel_picklist_<platform>_<YYYY-MM-DD>.pdf', () => {
    const fixedDate = new Date('2026-12-31T12:30:00Z');

    expect(
      buildPicklistDownloadFileName({
        labels: [{ platform: 'meesho' }, { platform: 'flipkart' }],
        date: fixedDate,
      })
    ).toBe('croplabel_picklist_meesho-flipkart_2026-12-31.pdf');
  });
});
