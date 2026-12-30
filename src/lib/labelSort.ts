import type { CropSettings, ParsedLabelPage, SortMode } from '@/types/label';

export interface SkuSummaryBucket {
  key: string;
  labelCount: number;
  totalQty: number;
  isMultiSku: boolean;
}

export interface CropSettingsValidationResult {
  valid: boolean;
  shopNameError?: string;
}

const naturalCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

const SHOP_NAME_REQUIRED_ERROR =
  'Please enter your Shop Name or turn off the Shop Name & Rating Footer.';

function getSortBucketRank(label: ParsedLabelPage): number {
  if (label.platform === 'unknown') return 2;
  if (label.isMultiSku) return 0;
  return 1;
}

function getPrimarySku(label: ParsedLabelPage): string {
  return label.skus[0]?.sku.trim() ?? '';
}

function compareEmptyLast(a: string, b: string): number | null {
  if ((a === '') === (b === '')) return null;
  return a === '' ? 1 : -1;
}

/**
 * Sort parsed labels while keeping Multi-SKU orders first (highest totalQty first),
 * recognized single-SKU orders sorted naturally by primary SKU, and unrecognized
 * pages last in their original relative order.
 */
export function sortParsedLabels(
  labels: ParsedLabelPage[],
  mode: SortMode
): ParsedLabelPage[] {
  if (mode === 'original') {
    return [...labels];
  }

  const indexed = labels.map((label, index) => ({ label, index }));

  indexed.sort((a, b) => {
    const aRank = getSortBucketRank(a.label);
    const bRank = getSortBucketRank(b.label);
    if (aRank !== bRank) return aRank - bRank;

    if (aRank === 2) {
      return a.index - b.index;
    }

    const aSku = getPrimarySku(a.label);
    const bSku = getPrimarySku(b.label);

    if (aRank === 0) {
      if (b.label.totalQty !== a.label.totalQty) {
        return b.label.totalQty - a.label.totalQty;
      }
      const emptyOrder = compareEmptyLast(aSku, bSku);
      if (emptyOrder !== null) return emptyOrder;

      const skuCmp = naturalCollator.compare(aSku, bSku);
      if (skuCmp !== 0) return skuCmp;
    } else {
      const emptyOrder = compareEmptyLast(aSku, bSku);
      if (emptyOrder !== null) return emptyOrder;

      if (aSku !== '') {
        const skuCmp = naturalCollator.compare(aSku, bSku);
        if (skuCmp !== 0) {
          return mode === 'sku-desc' ? -skuCmp : skuCmp;
        }
      }

      if (b.label.totalQty !== a.label.totalQty) {
        return b.label.totalQty - a.label.totalQty;
      }
    }

    const orderCmp = naturalCollator.compare(
      a.label.orderId ?? '',
      b.label.orderId ?? ''
    );
    if (orderCmp !== 0) return orderCmp;

    return a.index - b.index;
  });

  return indexed.map((entry) => entry.label);
}

/**
 * Summarize label counts and total quantities across Multi-SKU, per-SKU,
 * Unknown SKU, and Unrecognized buckets.
 */
export function summarizeSkus(labels: ParsedLabelPage[]): SkuSummaryBucket[] {
  type BucketKind = 'multi' | 'sku' | 'unknown-sku' | 'unrecognized';
  interface InternalBucket extends SkuSummaryBucket {
    kind: BucketKind;
  }

  const buckets = new Map<string, InternalBucket>();

  for (const label of labels) {
    let id: string;
    let key: string;
    let isMultiSku = false;
    let kind: BucketKind;

    if (label.platform === 'unknown') {
      kind = 'unrecognized';
      key = 'Unrecognized';
      id = 'unrecognized';
    } else if (label.isMultiSku) {
      kind = 'multi';
      key = 'Multi-SKU';
      isMultiSku = true;
      id = 'multi';
    } else {
      const primarySku = getPrimarySku(label);
      if (primarySku) {
        kind = 'sku';
        key = primarySku;
        id = `sku:${primarySku}`;
      } else {
        kind = 'unknown-sku';
        key = 'Unknown SKU';
        id = 'unknown-sku';
      }
    }

    const existing = buckets.get(id);
    if (existing) {
      existing.labelCount += 1;
      existing.totalQty += label.totalQty;
    } else {
      buckets.set(id, {
        kind,
        key,
        labelCount: 1,
        totalQty: label.totalQty,
        isMultiSku,
      });
    }
  }

  const kindOrder: Record<BucketKind, number> = {
    multi: 0,
    sku: 1,
    'unknown-sku': 2,
    unrecognized: 3,
  };

  return Array.from(buckets.values())
    .sort((a, b) => {
      const rankDiff = kindOrder[a.kind] - kindOrder[b.kind];
      if (rankDiff !== 0) return rankDiff;
      return naturalCollator.compare(a.key, b.key);
    })
    .map(({ key, labelCount, totalQty, isMultiSku }) => ({
      key,
      labelCount,
      totalQty,
      isMultiSku,
    }));
}

/**
 * Format the bottom-left SKU stamp text for a cropped label, truncating cleanly
 * with "..." when exceeding maxChars (clamped to >= 4).
 */
export function formatBottomLeftSkuStamp(
  label: ParsedLabelPage,
  maxChars = 58
): string {
  const limit = Math.max(4, Math.floor(maxChars));

  let text: string;
  if (label.skus.length === 0) {
    text = 'SKU: N/A';
  } else if (label.isMultiSku || label.skus.length > 1) {
    const items = label.skus.map((s) => `${s.sku}x${s.qty}`).join(', ');
    text = `MULTI-SKU (Qty: ${label.totalQty}): ${items}`;
  } else {
    const item = label.skus[0];
    text = `SKU: ${item.sku} (Qty: ${item.qty})`;
  }

  if (text.length <= limit) {
    return text;
  }

  return `${text.slice(0, limit - 3)}...`;
}

/**
 * Validate crop/export settings before rendering or downloading.
 */
export function validateCropSettings(
  settings: CropSettings
): CropSettingsValidationResult {
  if (settings.footerEnabled && settings.shopName.trim().length === 0) {
    return {
      valid: false,
      shopNameError: SHOP_NAME_REQUIRED_ERROR,
    };
  }

  return { valid: true };
}
