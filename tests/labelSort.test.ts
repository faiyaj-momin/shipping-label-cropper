import { describe, it, expect } from 'vitest';
import {
  sortParsedLabels,
  summarizeSkus,
  formatBottomLeftSkuStamp,
  validateCropSettings,
  filterParsedLabels,
  findDuplicateOrderIds,
  deduplicateByOrderId,
  buildPicklistSummary,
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
    courier: overrides.courier !== undefined ? overrides.courier : 'Delhivery',
    paymentType: overrides.paymentType ?? 'cod',
    orderId: overrides.orderId !== undefined ? overrides.orderId : 'ORD-1',
  };
}

function makeSettings(overrides: Partial<CropSettings> = {}): CropSettings {
  return {
    meeshoMode: 'label-invoice',
    paperSize: '4x6',
    sortMode: 'sku-asc',
    skuStampEnabled: true,
    qtyBadgeEnabled: true,
    includePicklistPage: false,
    footerEnabled: true,
    shopName: 'My Awesome Shop',
    rating: 5,
    showRating: true,
    footerStyle: 'thermal-bw',
    footerFontSize: 'md',
    languageMode: 'auto',
    stickerEnabled: false,
    stickerMode: 'auto-monument',
    stickerPresetId: 'taj-mahal',
    stickerCustomDataUrl: null,
    stickerRenderStyle: 'dither',
    stickerThreshold: 128,
    stickerSide: 'left',
    qrEnabled: false,
    qrInput: '',
    qrCaption: 'WhatsApp Support',
    promoText: '',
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

  it('validates QR target when footerEnabled and qrEnabled are true', () => {
    const invalid = validateCropSettings(
      makeSettings({ footerEnabled: true, shopName: 'Shop', qrEnabled: true, qrInput: 'bad' })
    );
    expect(invalid.valid).toBe(false);
    expect(invalid.qrError).toMatch(/whatsapp|url/i);

    const validPhone = validateCropSettings(
      makeSettings({ footerEnabled: true, shopName: 'Shop', qrEnabled: true, qrInput: '9876543210' })
    );
    expect(validPhone.valid).toBe(true);
    expect(validPhone.qrError).toBeUndefined();
  });
});

describe('v2 filtering, courier grouping, duplicates, and picklist summary', () => {
  it('groups by courier first in courier-sku-asc mode while keeping Multi-SKU first inside each courier', () => {
    const labels = [
      makeLabel({ id: 'v1', courier: 'Valmo', isMultiSku: false, skus: [{ sku: 'SKU_A', qty: 1 }], totalQty: 1 }),
      makeLabel({ id: 'd1', courier: 'Delhivery', isMultiSku: false, skus: [{ sku: 'SKU_Z', qty: 1 }], totalQty: 1 }),
      makeLabel({ id: 'd2', courier: 'Delhivery', isMultiSku: true, skus: [{ sku: 'SKU_B', qty: 2 }, { sku: 'SKU_C', qty: 1 }], totalQty: 3 }),
      makeLabel({ id: 'u1', platform: 'unknown', courier: null, isMultiSku: true, skus: [], totalQty: 0 }),
    ];

    const sorted = sortParsedLabels(labels, 'courier-sku-asc');
    expect(sorted.map((l) => l.id)).toEqual(['d2', 'd1', 'v1', 'u1']);
  });

  it('filters by courier and paymentType', () => {
    const labels = [
      makeLabel({ id: '1', courier: 'Valmo', paymentType: 'cod' }),
      makeLabel({ id: '2', courier: 'Valmo', paymentType: 'prepaid' }),
      makeLabel({ id: '3', courier: 'Delhivery', paymentType: 'cod' }),
    ];

    expect(filterParsedLabels(labels, { courier: 'Valmo', payment: 'all' }).map((l) => l.id)).toEqual(['1', '2']);
    expect(filterParsedLabels(labels, { courier: 'all', payment: 'prepaid' }).map((l) => l.id)).toEqual(['2']);
    expect(filterParsedLabels(labels, { courier: 'Delhivery', payment: 'cod' }).map((l) => l.id)).toEqual(['3']);
  });

  it('detects and removes duplicate Order IDs while keeping null orderIds intact', () => {
    const labels = [
      makeLabel({ id: 'a', orderId: 'ORD-100' }),
      makeLabel({ id: 'b', orderId: 'ord-100' }),
      makeLabel({ id: 'c', orderId: 'ORD-200' }),
      makeLabel({ id: 'd', orderId: null }),
      makeLabel({ id: 'e', orderId: null }),
    ];

    const dupes = findDuplicateOrderIds(labels);
    expect(Array.from(dupes.keys())).toEqual(['ORD-100']);
    expect(dupes.get('ORD-100')?.map((l) => l.id)).toEqual(['a', 'b']);

    const { uniqueLabels, removedCount } = deduplicateByOrderId(labels);
    expect(removedCount).toBe(1);
    expect(uniqueLabels.map((l) => l.id)).toEqual(['a', 'c', 'd', 'e']);
  });

  it('builds picklist summary aggregating multi-SKU individual line items, couriers, and payment counts', () => {
    const labels = [
      makeLabel({
        id: 'm1',
        courier: 'Valmo',
        paymentType: 'cod',
        isMultiSku: true,
        skus: [
          { sku: 'BS_RED', qty: 2 },
          { sku: 'BS_BLUE', qty: 1 },
        ],
        totalQty: 3,
      }),
      makeLabel({
        id: 's1',
        courier: 'Delhivery',
        paymentType: 'prepaid',
        isMultiSku: false,
        skus: [{ sku: 'BS_RED', qty: 1 }],
        totalQty: 1,
      }),
    ];

    const summary = buildPicklistSummary(labels);
    expect(summary.totalOrders).toBe(2);
    expect(summary.totalPieces).toBe(4);
    expect(summary.multiSkuCount).toBe(1);
    expect(summary.codCount).toBe(1);
    expect(summary.prepaidCount).toBe(1);
    expect(summary.skuRows[0]).toEqual({
      sku: 'BS_RED',
      orders: 2,
      totalQty: 3,
      hasMultiSku: true,
    });
    expect(summary.courierBreakdown).toEqual([
      { courier: 'Delhivery', orders: 1, pieces: 1 },
      { courier: 'Valmo', orders: 1, pieces: 3 },
    ]);
  });
});
