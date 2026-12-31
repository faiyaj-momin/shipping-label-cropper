import { normalizeQrTarget } from '@/lib/qrGenerator';
import type { CropSettings, ParsedLabelPage, PaymentType, SortMode } from '@/types/label';

export interface SkuSummaryBucket {
  key: string;
  labelCount: number;
  totalQty: number;
  isMultiSku: boolean;
}

export interface LabelFilterOptions {
  courier: string | 'all';
  payment: PaymentType | 'all';
}

export interface PicklistSkuRow {
  sku: string;
  orders: number;
  totalQty: number;
  hasMultiSku: boolean;
}

export interface PicklistCourierRow {
  courier: string;
  orders: number;
  pieces: number;
}

export interface PicklistSummary {
  totalOrders: number;
  totalPieces: number;
  multiSkuCount: number;
  codCount: number;
  prepaidCount: number;
  unknownPaymentCount: number;
  courierBreakdown: PicklistCourierRow[];
  skuRows: PicklistSkuRow[];
}

export interface CropSettingsValidationResult {
  valid: boolean;
  shopNameError?: string;
  qrError?: string;
}

const naturalCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

const SHOP_NAME_REQUIRED_ERROR =
  'Please enter your Shop Name or turn off the Shop Name & Rating Footer.';
const QR_TARGET_INVALID_ERROR =
  'Enter a 10-digit WhatsApp number or valid https:// URL for the QR code, or turn off QR Code.';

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
    const aUnknown = aRank === 2;
    const bUnknown = bRank === 2;
    if (aUnknown !== bUnknown) return aUnknown ? 1 : -1;
    if (aUnknown && bUnknown) return a.index - b.index;

    if (mode === 'courier-sku-asc') {
      const aCourier = a.label.courier?.trim() ?? '';
      const bCourier = b.label.courier?.trim() ?? '';
      const courierEmptyOrder = compareEmptyLast(aCourier, bCourier);
      if (courierEmptyOrder !== null) return courierEmptyOrder;
      if (aCourier !== '' && bCourier !== '') {
        const courierCmp = naturalCollator.compare(aCourier, bCourier);
        if (courierCmp !== 0) return courierCmp;
      }
    }

    if (aRank !== bRank) return aRank - bRank;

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
 * Filter labels by selected courier and payment type ('cod' | 'prepaid' | 'unknown').
 */
export function filterParsedLabels(
  labels: ParsedLabelPage[],
  filter: LabelFilterOptions
): ParsedLabelPage[] {
  return labels.filter((label) => {
    if (filter.courier !== 'all') {
      const labelCourier = (label.courier?.trim() || 'Unknown').toLowerCase();
      if (labelCourier !== filter.courier.toLowerCase()) {
        return false;
      }
    }
    if (filter.payment !== 'all' && label.paymentType !== filter.payment) {
      return false;
    }
    return true;
  });
}

/**
 * Find non-empty Order IDs that appear more than once across the loaded batch.
 */
export function findDuplicateOrderIds(
  labels: ParsedLabelPage[]
): Map<string, ParsedLabelPage[]> {
  const byOrder = new Map<string, ParsedLabelPage[]>();
  for (const label of labels) {
    const orderId = label.orderId?.trim();
    if (!orderId) continue;
    const key = orderId.toLowerCase();
    const list = byOrder.get(key) ?? [];
    list.push(label);
    byOrder.set(key, list);
  }

  const duplicates = new Map<string, ParsedLabelPage[]>();
  for (const list of byOrder.values()) {
    if (list.length > 1) {
      const displayOrderId = list[0].orderId!.trim();
      duplicates.set(displayOrderId, list);
    }
  }
  return duplicates;
}

/**
 * Keep the first occurrence of each non-empty Order ID (case-insensitive)
 * while preserving labels with null/empty orderId.
 */
export function deduplicateByOrderId(labels: ParsedLabelPage[]): {
  uniqueLabels: ParsedLabelPage[];
  removedCount: number;
} {
  const seen = new Set<string>();
  const uniqueLabels: ParsedLabelPage[] = [];
  let removedCount = 0;

  for (const label of labels) {
    const orderId = label.orderId?.trim();
    if (!orderId) {
      uniqueLabels.push(label);
      continue;
    }
    const key = orderId.toLowerCase();
    if (seen.has(key)) {
      removedCount += 1;
      continue;
    }
    seen.add(key);
    uniqueLabels.push(label);
  }

  return { uniqueLabels, removedCount };
}

/**
 * Build a warehouse picking summary breaking down totals, couriers,
 * and individual SKU quantities across all orders (including multi-SKU line items).
 */
export function buildPicklistSummary(labels: ParsedLabelPage[]): PicklistSummary {
  let totalPieces = 0;
  let multiSkuCount = 0;
  let codCount = 0;
  let prepaidCount = 0;
  let unknownPaymentCount = 0;

  const courierMap = new Map<string, PicklistCourierRow>();
  const skuMap = new Map<string, PicklistSkuRow>();

  for (const label of labels) {
    totalPieces += label.totalQty;
    if (label.isMultiSku) multiSkuCount += 1;
    if (label.paymentType === 'cod') codCount += 1;
    else if (label.paymentType === 'prepaid') prepaidCount += 1;
    else unknownPaymentCount += 1;

    const courierName = label.courier?.trim() || 'Unknown';
    const existingCourier = courierMap.get(courierName);
    if (existingCourier) {
      existingCourier.orders += 1;
      existingCourier.pieces += label.totalQty;
    } else {
      courierMap.set(courierName, {
        courier: courierName,
        orders: 1,
        pieces: label.totalQty,
      });
    }

    const seenInOrder = new Set<string>();
    if (label.skus.length === 0) {
      const skuKey = label.platform === 'unknown' ? 'Unrecognized Page' : 'Unknown SKU';
      const existing = skuMap.get(skuKey);
      if (existing) {
        existing.orders += 1;
        existing.totalQty += label.totalQty;
      } else {
        skuMap.set(skuKey, {
          sku: skuKey,
          orders: 1,
          totalQty: label.totalQty,
          hasMultiSku: false,
        });
      }
    } else {
      for (const item of label.skus) {
        const skuName = item.sku.trim() || 'Unknown SKU';
        const skuKey = skuName.toLowerCase();
        const existing = skuMap.get(skuKey);
        const isFirstHitInOrder = !seenInOrder.has(skuKey);
        seenInOrder.add(skuKey);
        if (existing) {
          if (isFirstHitInOrder) existing.orders += 1;
          existing.totalQty += item.qty;
          if (label.isMultiSku) existing.hasMultiSku = true;
        } else {
          skuMap.set(skuKey, {
            sku: skuName,
            orders: 1,
            totalQty: item.qty,
            hasMultiSku: label.isMultiSku,
          });
        }
      }
    }
  }

  return {
    totalOrders: labels.length,
    totalPieces,
    multiSkuCount,
    codCount,
    prepaidCount,
    unknownPaymentCount,
    courierBreakdown: Array.from(courierMap.values()).sort((a, b) =>
      naturalCollator.compare(a.courier, b.courier)
    ),
    skuRows: Array.from(skuMap.values()).sort((a, b) => {
      if (b.totalQty !== a.totalQty) return b.totalQty - a.totalQty;
      return naturalCollator.compare(a.sku, b.sku);
    }),
  };
}

/**
 * Validate crop/export settings before rendering or downloading.
 */
export function validateCropSettings(
  settings: CropSettings
): CropSettingsValidationResult {
  const shopNameError =
    settings.footerEnabled && settings.shopName.trim().length === 0
      ? SHOP_NAME_REQUIRED_ERROR
      : undefined;

  const qrError =
    settings.footerEnabled &&
    settings.qrEnabled &&
    normalizeQrTarget(settings.qrInput) === null
      ? QR_TARGET_INVALID_ERROR
      : undefined;

  return {
    valid: !shopNameError && !qrError,
    shopNameError,
    qrError,
  };
}
