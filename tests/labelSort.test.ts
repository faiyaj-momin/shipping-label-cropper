import { describe, it, expect } from 'vitest';
import {
  sortParsedLabels,
  summarizeSkus,
  formatBottomLeftSkuStamp,
  validateCropSettings,
} from '@/lib/labelSort';
import type { CropSettings, ParsedLabelPage } from '@/types/label';

function makeLabel(overrides: Partial<ParsedLabelPage> = {}): ParsedLabelPage {
  return {
    id: overrides.id ?? 'label-1',
    fileId: overrides.fileId ?? 'file-1',
    fileName: overrides.fileName ?? 'labels.pdf',
    pageIndex: overrides.pageIndex ?? 0,
    platform: overrides.platform ?? 'meesho',
    cropBox: overrides.cropBox ?? { x: 10, y: 10, width: 300, height: 400 },
    pageWidth: overrides.pageWidth ?? 595,
    pageHeight: overrides.pageHeight ?? 842,
    skus: overrides.skus ?? [{ sku: 'SKU_1', qty: 1 }],
    totalQty: overrides.totalQty ?? 1,
    isMultiSku: overrides.isMultiSku ?? false,
    state: overrides.state ?? 'West Bengal',
    language: overrides.language ?? 'bn',
    messageIndex: overrides.messageIndex ?? 0,
    courier: overrides.courier ?? 'Delhivery',
    orderId: overrides.orderId ?? 'ORD-1',
  };
}

function makeSettings(overrides: Partial<CropSettings> = {}): CropSettings {
  return {
    meeshoMode: 'label-invoice',
    sortMode: 'sku-asc',
    skuStampEnabled: true,
    footerEnabled: true,
    shopName: 'My Awesome Shop',
    rating: 5,
    showRating: true,
    footerStyle: 'thermal-bw',
    footerFontSize: 'md',
    languageMode: 'auto',
    ...overrides,
  };
}

describe('sortParsedLabels', () => {
  it('returns a new array without mutating input and preserves order in original mode', () => {
    const input = [
      makeLabel({ id: 'single-1', skus: [{ sku: 'SKU_10', qty: 1 }], totalQty: 1 }),
      makeLabel({ id: 'unknown-1', platform: 'unknown', skus: [], totalQty: 0 }),
      makeLabel({
        id: 'multi-1',
        isMultiSku: true,
        skus: [
          { sku: 'A', qty: 2 },
          { sku: 'B', qty: 1 },
        ],
        totalQty: 3,
      }),
    ];
    const snapshot = [...input];

    const result = sortParsedLabels(input, 'original');
    expect(result).not.toBe(input);
    expect(result.map((l) => l.id)).toEqual(['single-1', 'unknown-1', 'multi-1']);
    expect(input).toEqual(snapshot);
  });

  it('places Multi-SKU orders first sorted by totalQty descending, with natural SKU, orderId, and index tie-breakers', () => {
    const labels = [
      makeLabel({ id: 'single-high-qty', skus: [{ sku: 'SKU_1', qty: 10 }], totalQty: 10 }),
      makeLabel({
        id: 'multi-qty2-b',
        isMultiSku: true,
        skus: [
          { sku: 'SKU_10', qty: 1 },
          { sku: 'SKU_X', qty: 1 },
        ],
        totalQty: 2,
        orderId: 'ORD-2',
      }),
      makeLabel({
        id: 'multi-qty5',
        isMultiSku: true,
        skus: [
          { sku: 'SKU_99', qty: 3 },
          { sku: 'SKU_1', qty: 2 },
        ],
        totalQty: 5,
        orderId: 'ORD-9',
      }),
      makeLabel({
        id: 'multi-qty2-a-ord2',
        isMultiSku: true,
        skus: [
          { sku: 'SKU_2', qty: 1 },
          { sku: 'SKU_Z', qty: 1 },
        ],
        totalQty: 2,
        orderId: 'ORD-2',
      }),
      makeLabel({
        id: 'multi-qty2-a-ord1',
        isMultiSku: true,
        skus: [
          { sku: 'SKU_2', qty: 1 },
          { sku: 'SKU_Z', qty: 1 },
        ],
        totalQty: 2,
        orderId: 'ORD-1',
      }),
    ];

    const asc = sortParsedLabels(labels, 'sku-asc');
    expect(asc.map((l) => l.id)).toEqual([
      'multi-qty5',
      'multi-qty2-a-ord1',
      'multi-qty2-a-ord2',
      'multi-qty2-b',
      'single-high-qty',
    ]);

    const desc = sortParsedLabels(labels, 'sku-desc');
    expect(desc.map((l) => l.id)).toEqual([
      'multi-qty5',
      'multi-qty2-a-ord1',
      'multi-qty2-a-ord2',
      'multi-qty2-b',
      'single-high-qty',
    ]);
  });

  it('sorts single-SKU orders naturally A->Z and Z->A, tie-broken by totalQty desc, orderId, and index, with empty-SKU last among recognized', () => {
    const labels = [
      makeLabel({ id: 'unknown-1', platform: 'unknown', skus: [], totalQty: 0, orderId: null }),
      makeLabel({ id: 'empty-sku-1', platform: 'flipkart', skus: [], totalQty: 1, orderId: 'ORD-5' }),
      makeLabel({ id: 'sku10-q1', skus: [{ sku: 'SKU_10', qty: 1 }], totalQty: 1, orderId: 'ORD-2' }),
      makeLabel({ id: 'sku2-q1-ord2', skus: [{ sku: 'SKU_2', qty: 1 }], totalQty: 1, orderId: 'ORD-2' }),
      makeLabel({ id: 'sku2-q3', skus: [{ sku: 'SKU_2', qty: 3 }], totalQty: 3, orderId: 'ORD-9' }),
      makeLabel({ id: 'sku2-q1-ord1', skus: [{ sku: 'SKU_2', qty: 1 }], totalQty: 1, orderId: 'ORD-1' }),
      makeLabel({ id: 'unknown-2', platform: 'unknown', skus: [], totalQty: 0, orderId: null }),
    ];

    const asc = sortParsedLabels(labels, 'sku-asc');
    expect(asc.map((l) => l.id)).toEqual([
      'sku2-q3',
      'sku2-q1-ord1',
      'sku2-q1-ord2',
      'sku10-q1',
      'empty-sku-1',
      'unknown-1',
      'unknown-2',
    ]);

    const desc = sortParsedLabels(labels, 'sku-desc');
    expect(desc.map((l) => l.id)).toEqual([
      'sku10-q1',
      'sku2-q3',
      'sku2-q1-ord1',
      'sku2-q1-ord2',
      'empty-sku-1',
      'unknown-1',
      'unknown-2',
    ]);
  });

  it('keeps unknown pages last in original relative order regardless of sort mode', () => {
    const labels = [
      makeLabel({ id: 'unk-first', platform: 'unknown', skus: [], totalQty: 0 }),
      makeLabel({ id: 'rec-1', skus: [{ sku: 'B', qty: 1 }], totalQty: 1 }),
      makeLabel({ id: 'unk-second', platform: 'unknown', skus: [], totalQty: 0, isMultiSku: true }),
      makeLabel({ id: 'rec-2', skus: [{ sku: 'A', qty: 1 }], totalQty: 1 }),
    ];

    expect(sortParsedLabels(labels, 'sku-asc').map((l) => l.id)).toEqual([
      'rec-2',
      'rec-1',
      'unk-first',
      'unk-second',
    ]);
    expect(sortParsedLabels(labels, 'sku-desc').map((l) => l.id)).toEqual([
      'rec-1',
      'rec-2',
      'unk-first',
      'unk-second',
    ]);
  });
});

describe('summarizeSkus', () => {
  it('aggregates Multi-SKU, per-SKU, Unknown SKU, and Unrecognized buckets with labelCount and totalQty', () => {
    const labels = [
      makeLabel({ id: '1', skus: [{ sku: 'SKU_10', qty: 2 }], totalQty: 2 }),
      makeLabel({ id: '2', skus: [{ sku: 'SKU_2', qty: 1 }], totalQty: 1 }),
      makeLabel({ id: '3', skus: [{ sku: 'SKU_2', qty: 3 }], totalQty: 3 }),
      makeLabel({
        id: '4',
        isMultiSku: true,
        skus: [
          { sku: 'SKU_1', qty: 1 },
          { sku: 'SKU_2', qty: 2 },
        ],
        totalQty: 3,
      }),
      makeLabel({
        id: '5',
        isMultiSku: true,
        skus: [
          { sku: 'SKU_3', qty: 2 },
          { sku: 'SKU_4', qty: 2 },
        ],
        totalQty: 4,
      }),
      makeLabel({ id: '6', platform: 'flipkart', skus: [], totalQty: 1 }),
      makeLabel({ id: '7', platform: 'unknown', skus: [], totalQty: 0 }),
    ];

    expect(summarizeSkus(labels)).toEqual([
      { key: 'Multi-SKU', labelCount: 2, totalQty: 7, isMultiSku: true },
      { key: 'SKU_2', labelCount: 2, totalQty: 4, isMultiSku: false },
      { key: 'SKU_10', labelCount: 1, totalQty: 2, isMultiSku: false },
      { key: 'Unknown SKU', labelCount: 1, totalQty: 1, isMultiSku: false },
      { key: 'Unrecognized', labelCount: 1, totalQty: 0, isMultiSku: false },
    ]);
  });

  it('returns empty array for no labels', () => {
    expect(summarizeSkus([])).toEqual([]);
  });
});

describe('formatBottomLeftSkuStamp', () => {
  it('formats single-SKU, empty-SKU, and Multi-SKU stamps correctly', () => {
    expect(
      formatBottomLeftSkuStamp(
        makeLabel({ skus: [{ sku: 'KURTA-RED-M', qty: 2 }], totalQty: 2, isMultiSku: false })
      )
    ).toBe('SKU: KURTA-RED-M (Qty: 2)');

    expect(
      formatBottomLeftSkuStamp(makeLabel({ skus: [], totalQty: 0, isMultiSku: false }))
    ).toBe('SKU: N/A');

    expect(
      formatBottomLeftSkuStamp(
        makeLabel({
          isMultiSku: true,
          skus: [
            { sku: 'A1', qty: 2 },
            { sku: 'B2', qty: 1 },
          ],
          totalQty: 3,
        })
      )
    ).toBe('MULTI-SKU (Qty: 3): A1x2, B2x1');
  });

  it('truncates long stamps to <= maxChars (default 58) with ellipsis and enforces maxChars >= 4', () => {
    const longMulti = makeLabel({
      isMultiSku: true,
      totalQty: 9,
      skus: [
        { sku: 'LONG_SKU_ALPHA_001', qty: 2 },
        { sku: 'LONG_SKU_BETA_002', qty: 1 },
        { sku: 'LONG_SKU_GAMMA_003', qty: 2 },
        { sku: 'LONG_SKU_DELTA_004', qty: 1 },
        { sku: 'LONG_SKU_EPSILON_005', qty: 2 },
        { sku: 'LONG_SKU_ZETA_006', qty: 1 },
      ],
    });

    const defaultStamp = formatBottomLeftSkuStamp(longMulti);
    expect(defaultStamp.length).toBeLessThanOrEqual(58);
    expect(defaultStamp.endsWith('...')).toBe(true);

    const customStamp = formatBottomLeftSkuStamp(longMulti, 24);
    expect(customStamp.length).toBeLessThanOrEqual(24);
    expect(customStamp.endsWith('...')).toBe(true);

    const minClamped = formatBottomLeftSkuStamp(longMulti, 2);
    expect(minClamped.length).toBe(4);
    expect(minClamped.endsWith('...')).toBe(true);
  });
});

describe('validateCropSettings', () => {
  it('returns invalid with shopNameError when footerEnabled is true and shopName is blank', () => {
    expect(validateCropSettings(makeSettings({ footerEnabled: true, shopName: '   ' }))).toEqual({
      valid: false,
      shopNameError: 'Please enter your Shop Name or turn off the Shop Name & Rating Footer.',
    });

    expect(validateCropSettings(makeSettings({ footerEnabled: true, shopName: '' }))).toEqual({
      valid: false,
      shopNameError: 'Please enter your Shop Name or turn off the Shop Name & Rating Footer.',
    });
  });

  it('returns valid when footerEnabled is false even if shopName is blank, or when shopName is non-empty', () => {
    expect(validateCropSettings(makeSettings({ footerEnabled: false, shopName: '   ' }))).toEqual({
      valid: true,
    });
    expect(validateCropSettings(makeSettings({ footerEnabled: true, shopName: '  Ananya Crafts  ' }))).toEqual({
      valid: true,
    });
  });
});
