import type { PaperSize, ParsedLabelPage } from '@/types/label';

export type DownloadPlatformHint = 'all' | 'meesho' | 'flipkart';

const IST_TIME_ZONE = 'Asia/Kolkata';
const IST_OFFSET_MS = 330 * 60 * 1000;

/**
 * Formats a Date as `YYYY-MM-DD` strictly in Indian Standard Time (Asia/Kolkata, UTC+05:30).
 */
export function formatIstDate(date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: IST_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;

    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fall back to deterministic UTC+05:30 offset arithmetic if ICU timeZone is unavailable.
  }

  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Resolves the `<platform>` filename segment from the active label batch.
 */
export function resolveDownloadPlatformSlug(
  labels: ReadonlyArray<Pick<ParsedLabelPage, 'platform'>>,
  fallbackHint: DownloadPlatformHint = 'all'
): string {
  let hasMeesho = false;
  let hasFlipkart = false;

  for (const label of labels) {
    if (label.platform === 'meesho') hasMeesho = true;
    else if (label.platform === 'flipkart') hasFlipkart = true;
  }

  if (hasMeesho && hasFlipkart) return 'meesho-flipkart';
  if (hasMeesho) return 'meesho';
  if (hasFlipkart) return 'flipkart';

  if (fallbackHint === 'meesho' || fallbackHint === 'flipkart') {
    return fallbackHint;
  }
  return 'labels';
}

/**
 * Builds `croplabel_<platform>_<YYYY-MM-DD>.pdf` (with `_4x4` or `_a4-4up` for non-4×6 layouts).
 */
export function buildLabelDownloadFileName(options: {
  labels: ReadonlyArray<Pick<ParsedLabelPage, 'platform'>>;
  paperSize: PaperSize;
  fallbackHint?: DownloadPlatformHint;
  date?: Date;
}): string {
  const platform = resolveDownloadPlatformSlug(
    options.labels,
    options.fallbackHint
  );
  const dateIst = formatIstDate(options.date);
  const sizeSegment =
    options.paperSize === '4x4'
      ? '_4x4'
      : options.paperSize === 'a4-4up'
        ? '_a4-4up'
        : '';

  return `croplabel_${platform}${sizeSegment}_${dateIst}.pdf`;
}

/**
 * Builds `croplabel_picklist_<platform>_<YYYY-MM-DD>.pdf` for standalone packing picklists.
 */
export function buildPicklistDownloadFileName(options: {
  labels: ReadonlyArray<Pick<ParsedLabelPage, 'platform'>>;
  fallbackHint?: DownloadPlatformHint;
  date?: Date;
}): string {
  const platform = resolveDownloadPlatformSlug(
    options.labels,
    options.fallbackHint
  );
  const dateIst = formatIstDate(options.date);
  return `croplabel_picklist_${platform}_${dateIst}.pdf`;
}
