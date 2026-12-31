import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { TextItemBox } from '@/types/label';
import {
  detectPlatform,
  analyzePageGeometry,
  parsePdfFile,
} from '@/lib/pdfParser';

const A4_W = 595;
const A4_H = 842;

function t(str: string, x: number, y: number, width = 80, height = 10): TextItemBox {
  return { str, x, y, width, height };
}

function buildMeeshoIgstFixture(disclaimerY = 245): TextItemBox[] {
  return [
    t('Customer Address', 24, 804, 96, 11),
    t('COD: Check the payable amount on the app', 310, 804, 240, 11),
    t('Priya Nair', 24, 788, 60, 10),
    t('12 Anna Salai, rayamangalam, Tamil Nadu, 603105', 24, 772, 220, 10),
    t('If undelivered, return to:', 24, 710, 130, 10),
    t('Seller Hub, Kolkata, West Bengal, 700001', 24, 696, 200, 10),
    t('Shadowfax', 340, 740, 65, 12),
    t('AWB1234567890', 340, 718, 95, 10),
    t('Product Details', 24, 520, 90, 11),
    t('SKU', 24, 502, 22, 10),
    t('Size', 180, 502, 22, 10),
    t('Qty', 245, 502, 20, 10),
    t('Color', 305, 502, 28, 10),
    t('Order No.', 390, 502, 48, 10),
    t('BS_PURPLE_', 24, 482, 72, 10),
    t('Free Size', 180, 482, 44, 10),
    t('1', 252, 482, 8, 10),
    t('Purple', 305, 482, 32, 10),
    t('9876543210_1', 390, 482, 78, 10),
    t('TAX INVOICE', 24, 440, 72, 11),
    t('Original For Recipient', 450, 440, 118, 10),
    t('Place of Supply: Tamil Nadu', 320, 412, 150, 10),
    t('IGST @5.0%', 320, 340, 62, 10),
    t('Tax is not payable on reverse charge basis.', 24, disclaimerY + 14, 240, 9),
    t('includes discounts for your city and online payments (as applicable)', 24, disclaimerY, 310, 9),
  ];
}

function buildMeeshoCgstSgstTallFixture(): TextItemBox[] {
  return [
    t('Customer Address', 24, 804, 96, 11),
    t('Prepaid: Do not collect cash', 310, 804, 180, 11),
    t('Ananya Roy', 24, 788, 62, 10),
    t('45 Shyambazar, kolkata, West Bengal, 700003', 24, 772, 225, 10),
    t('If undelivered, return to:', 24, 710, 130, 10),
    t('Delhivery', 340, 740, 58, 12),
    t('Product Details', 24, 520, 90, 11),
    t('SKU', 24, 502, 22, 10),
    t('Size', 180, 502, 22, 10),
    t('Qty', 245, 502, 20, 10),
    t('Color', 305, 502, 28, 10),
    t('Order No.', 390, 502, 48, 10),
    t('BS_BEIGE_1', 24, 482, 68, 10),
    t('Free Size', 180, 482, 44, 10),
    t('1', 252, 482, 8, 10),
    t('Beige', 305, 482, 28, 10),
    t('1122334455_1', 390, 482, 78, 10),
    t('TAX INVOICE', 24, 440, 72, 11),
    t('Original For Recipient', 450, 440, 118, 10),
    t('Place of Supply: West Bengal', 320, 412, 160, 10),
    t('SGST @2.5%', 320, 322, 62, 10),
    t('CGST @2.5%', 320, 304, 62, 10),
    t('Tax is not payable on reverse charge basis.', 24, 229, 240, 9),
    t('includes discounts for your city and online payments (as applicable)', 24, 215, 310, 9),
  ];
}

function buildMeeshoMultiSkuFixture(): TextItemBox[] {
  return [
    t('Customer Address', 24, 804, 96, 11),
    t('Valmo', 340, 740, 42, 12),
    t('Rahul Sharma', 24, 788, 72, 10),
    t('Main Road, Near Station, 834001', 24, 772, 180, 10),
    t('If undelivered, return to:', 24, 710, 130, 10),
    t('Product Details', 24, 540, 90, 11),
    t('SKU', 24, 522, 22, 10),
    t('Size', 180, 522, 22, 10),
    t('Qty', 245, 522, 20, 10),
    t('Color', 305, 522, 28, 10),
    t('Order No.', 390, 522, 48, 10),
    t('BS_PURPLE_', 24, 502, 72, 10),
    t('Free Size', 180, 502, 44, 10),
    t('2', 252, 502, 8, 10),
    t('Purple', 305, 502, 32, 10),
    t('5566778899_1', 390, 502, 78, 10),
    t('DC_COM2_7FT_PINK_m', 24, 480, 122, 10),
    t('7FT', 180, 480, 22, 10),
    t('1', 252, 480, 8, 10),
    t('Pink', 305, 480, 24, 10),
    t('5566778899_2', 390, 480, 78, 10),
    t('TAX INVOICE', 24, 440, 72, 11),
    t('Original For Recipient', 450, 440, 118, 10),
    t('Place of Supply:', 320, 412, 78, 10),
    t('Jharkhand', 402, 412, 52, 10),
    t('includes discounts for your city', 24, 240, 180, 9),
  ];
}

function buildFlipkartFixture(): TextItemBox[] {
  return [
    // Centered top Shipping Label (x roughly 190..405, y roughly 456..810)
    t('STD', 192, 798, 28, 11),
    t('E-Kart Logistics', 298, 798, 92, 11),
    t('Ordered through', 192, 778, 86, 10),
    t('Flipkart', 284, 778, 42, 10),
    t('OD332198765432109800', 192, 760, 130, 9),
    t('Shipping/Customer address:', 192, 730, 135, 9),
    t('Sourav Das', 192, 716, 62, 9),
    t('18 Ultadanga Main Rd, KOLKATA - 700015, IN-WB', 192, 702, 205, 9),
    t('Sold By: Vistara Textile, Surat, Gujarat, 395002', 192, 650, 198, 8),
    t('SKU ID | Description', 192, 595, 110, 9),
    t('QTY', 376, 595, 22, 9),
    t('1 | BS1_BEIGE | VISTARA TEXTILE COTTON BEDSHEET | 1', 192, 576, 208, 8),
    t('FMPC3982112233', 192, 535, 95, 9),
    t('Use Transparent Packaging', 192, 515, 130, 8),
    t('Not for resale. Printed at 12:30 hrs', 192, 456, 165, 8),
    // Bottom full-width Tax Invoice (x spans 24..570, y <= 420)
    t('Tax Invoice', 24, 418, 72, 12),
    t('Billing ADDRESS: Surat, Gujarat, 395002', 24, 390, 210, 9),
    t('Shipping ADDRESS: KOLKATA - 700015, IN-WB', 310, 390, 255, 9),
    t('BS1_BEIGE', 24, 340, 62, 9),
    t('Grand Total: 599.00', 460, 280, 108, 10),
  ];
}

const mockGetDocument = vi.fn();
const mockGlobalWorkerOptions = { workerSrc: '' };

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: mockGlobalWorkerOptions,
  getDocument: mockGetDocument,
}));

describe('pdfParser geometry and extraction', () => {
  beforeEach(() => {
    mockGetDocument.mockReset();
    mockGlobalWorkerOptions.workerSrc = '';
  });

  it('detects Meesho, Flipkart, and unknown platforms accurately', () => {
    expect(detectPlatform(buildMeeshoIgstFixture())).toBe('meesho');
    expect(detectPlatform(buildFlipkartFixture())).toBe('flipkart');
    expect(
      detectPlatform([t('Hello World Invoice', 50, 700), t('Random Receipt #42', 50, 680)])
    ).toBe('unknown');
  });

  it('parses Meesho IGST order in label-invoice and label-only modes', () => {
    const items = buildMeeshoIgstFixture(245);

    const full = analyzePageGeometry(items, A4_W, A4_H, 'label-invoice');
    expect(full.platform).toBe('meesho');
    expect(full.skus).toEqual([{ sku: 'BS_PURPLE_', qty: 1 }]);
    expect(full.totalQty).toBe(1);
    expect(full.isMultiSku).toBe(false);
    expect(full.state).toBe('Tamil Nadu');
    expect(full.courier).toBe('Shadowfax');
    expect(full.orderId).toBe('9876543210_1');
    // Disclaimer at y=245 -> bottom padding extends below 245 (245 - 12 = 233)
    expect(full.cropBox.y).toBe(233);
    expect(full.cropBox.y + full.cropBox.height).toBeCloseTo(829, 0);
    expect(full.cropBox.x).toBe(10);
    expect(full.cropBox.x + full.cropBox.width).toBe(582);

    const labelOnly = analyzePageGeometry(items, A4_W, A4_H, 'label-only');
    expect(labelOnly.platform).toBe('meesho');
    // TAX INVOICE glyph top is 440 + 11 = 451 -> cropBox.y stops cleanly above 451 while keeping SKU row (y=482) inside
    expect(labelOnly.cropBox.y).toBeGreaterThan(451);
    expect(labelOnly.cropBox.y).toBeLessThan(482);
    expect(labelOnly.cropBox.y + labelOnly.cropBox.height).toBeCloseTo(829, 0);
    expect(labelOnly.skus).toEqual([{ sku: 'BS_PURPLE_', qty: 1 }]);
  });

  it('matches Meesho anchors split across multiple TextItemBox spans on the same baseline', () => {
    const items = buildMeeshoCgstSgstTallFixture().filter(
      (item) =>
        !item.str.includes('includes discounts') &&
        !item.str.includes('Tax is not payable') &&
        item.str !== 'TAX INVOICE' &&
        item.str !== 'Customer Address' &&
        item.str !== 'If undelivered, return to:' &&
        !item.str.startsWith('Place of Supply')
    );
    items.push(
      t('Customer', 24, 804, 52, 11),
      t('Address', 80, 804, 42, 11),
      t('If', 24, 710, 10, 10),
      t('undelivered, return to:', 38, 710, 116, 10),
      t('TAX', 24, 440, 24, 11),
      t('INVOICE', 52, 440, 46, 11),
      t('Place of', 320, 412, 42, 10),
      t('Supply: West Bengal', 366, 412, 110, 10),
      t('includes', 24, 215, 42, 9),
      t('discounts for', 70, 215, 62, 9),
      t('your city', 136, 215, 44, 9)
    );

    const full = analyzePageGeometry(items, A4_W, A4_H, 'label-invoice');
    expect(full.cropBox.y).toBe(203);
    expect(full.state).toBe('West Bengal');

    // Verify split Place of Supply fallback when Customer Address has no state
    const noStateAddrItems = items.filter(
      (item) => !item.str.includes('West Bengal, 700003')
    );
    const fallbackParsed = analyzePageGeometry(
      noStateAddrItems,
      A4_W,
      A4_H,
      'label-invoice'
    );
    expect(fallbackParsed.state).toBe('West Bengal');

    const labelOnly = analyzePageGeometry(items, A4_W, A4_H, 'label-only');
    expect(labelOnly.cropBox.y).toBeGreaterThan(451);
    expect(labelOnly.cropBox.y).toBeLessThan(482);
  });

  it('dynamically extends cropBox.y for tall Meesho CGST+SGST orders without clipping', () => {
    const tall = analyzePageGeometry(
      buildMeeshoCgstSgstTallFixture(),
      A4_W,
      A4_H,
      'label-invoice'
    );
    const standard = analyzePageGeometry(
      buildMeeshoIgstFixture(245),
      A4_W,
      A4_H,
      'label-invoice'
    );

    expect(tall.platform).toBe('meesho');
    expect(tall.skus).toEqual([{ sku: 'BS_BEIGE_1', qty: 1 }]);
    expect(tall.state).toBe('West Bengal');
    expect(tall.courier).toBe('Delhivery');
    // Tall disclaimer at y=215 -> yBottom = 203, well below standard yBottom = 233
    expect(tall.cropBox.y).toBe(203);
    expect(tall.cropBox.y).toBeLessThan(215);
    expect(tall.cropBox.y).toBeLessThan(standard.cropBox.y);
  });

  it('extracts multiple SKUs, sums qty, and falls back to Place of Supply for state', () => {
    const multi = analyzePageGeometry(
      buildMeeshoMultiSkuFixture(),
      A4_W,
      A4_H,
      'label-invoice'
    );

    expect(multi.platform).toBe('meesho');
    expect(multi.isMultiSku).toBe(true);
    expect(multi.skus).toEqual([
      { sku: 'BS_PURPLE_', qty: 2 },
      { sku: 'DC_COM2_7FT_PINK_m', qty: 1 },
    ]);
    expect(multi.totalQty).toBe(3);
    expect(multi.state).toBe('Jharkhand');
    expect(multi.courier).toBe('Valmo');
    expect(multi.orderId).toBe('5566778899_1');
  });

  it('crops centered Flipkart shipping label excluding bottom full-width Tax Invoice', () => {
    const flipkart = analyzePageGeometry(
      buildFlipkartFixture(),
      A4_W,
      A4_H,
      'label-invoice'
    );

    expect(flipkart.platform).toBe('flipkart');
    expect(flipkart.cropBox.x).toBeGreaterThan(160);
    expect(flipkart.cropBox.x + flipkart.cropBox.width).toBeLessThan(440);
    expect(flipkart.cropBox.y).toBeGreaterThan(430);
    expect(flipkart.cropBox.y).toBeLessThan(456);
    expect(flipkart.state).toBe('West Bengal');
    expect(flipkart.skus).toEqual([{ sku: 'BS1_BEIGE', qty: 1 }]);
    expect(flipkart.totalQty).toBe(1);
    expect(flipkart.isMultiSku).toBe(false);
    expect(flipkart.courier).toBe('E-Kart Logistics');
    expect(flipkart.orderId).toBe('OD332198765432109800');
  });

  it('parses Flipkart rows split across separate text items', () => {
    const items = buildFlipkartFixture().filter(
      (item) => !item.str.startsWith('1 | BS1_BEIGE')
    );
    items.push(
      t('1', 192, 576, 8, 8),
      t('BS2-PINK | VISTARA COTTON 200TC', 206, 576, 152, 8),
      t('2', 382, 576, 8, 8)
    );

    const parsed = analyzePageGeometry(items, A4_W, A4_H, 'label-invoice');
    expect(parsed.skus).toEqual([{ sku: 'BS2-PINK', qty: 2 }]);
    expect(parsed.totalQty).toBe(2);
  });

  it('does not leak seller state from Flipkart Sold By when customer address lacks a state', () => {
    const items = buildFlipkartFixture().filter(
      (item) => !item.str.includes('IN-WB')
    );
    const parsed = analyzePageGeometry(items, A4_W, A4_H, 'label-invoice');
    expect(parsed.platform).toBe('flipkart');
    expect(parsed.state).toBeNull();
  });

  it('ignores Flipkart HBD/CPD/GSTIN metadata sitting in left or right sidebar above IN-WB', () => {
    // Strip bottom invoice Shipping ADDRESS so test strictly exercises top Shipping/Customer address
    const base = buildFlipkartFixture().filter(
      (item) => !item.str.startsWith('Shipping ADDRESS:')
    );

    const rightSidebarItems = [
      ...base,
      t('HBD: 02-01', 345, 720, 56, 8),
      t('CPD: 05-01', 345, 710, 56, 8),
    ];
    const withRightSidebar = analyzePageGeometry(
      rightSidebarItems,
      A4_W,
      A4_H,
      'label-invoice'
    );
    expect(withRightSidebar.state).toBe('West Bengal');

    const leftSidebarItems = base
      .filter((item) => item.y < 690 || item.y > 740)
      .concat([
        t('Shipping/Customer address:', 248, 730, 130, 9),
        t('Sourav Das', 248, 716, 62, 9),
        t('KOLKATA - 700015, IN-WB', 248, 702, 145, 9),
        t('HBD: 02-01', 190, 718, 48, 8),
        t('GSTIN: 19ABCDE', 190, 708, 48, 8),
      ]);
    const withLeftSidebar = analyzePageGeometry(
      leftSidebarItems,
      A4_W,
      A4_H,
      'label-invoice'
    );
    expect(withLeftSidebar.state).toBe('West Bengal');
  });

  it('prioritizes Flipkart QTY column over trailing digits like GSM 200 in description', () => {
    const items = buildFlipkartFixture().filter(
      (item) => !item.str.startsWith('1 | BS1_BEIGE')
    );
    items.push(
      t('1', 192, 576, 8, 8),
      t('BS3_GOLD | VISTARA TOWEL GSM 200', 206, 576, 152, 8),
      t('1', 382, 576, 8, 8)
    );

    const parsed = analyzePageGeometry(items, A4_W, A4_H, 'label-invoice');
    expect(parsed.skus).toEqual([{ sku: 'BS3_GOLD', qty: 1 }]);
    expect(parsed.totalQty).toBe(1);
  });

  it('returns unknown platform with full-page cropBox fallback', () => {
    const unknown = analyzePageGeometry(
      [t('Packing Slip #99', 40, 760), t('Thank you', 40, 740)],
      A4_W,
      A4_H,
      'label-invoice'
    );

    expect(unknown.platform).toBe('unknown');
    expect(unknown.cropBox).toEqual({ x: 0, y: 0, width: A4_W, height: A4_H });
    expect(unknown.skus).toEqual([]);
    expect(unknown.totalQty).toBe(0);
    expect(unknown.isMultiSku).toBe(false);
    expect(unknown.state).toBeNull();
    expect(unknown.courier).toBeNull();
    expect(unknown.paymentType).toBe('unknown');
    expect(unknown.orderId).toBeNull();
  });

  it('extracts COD and Prepaid payment types and handles split Tax Invoice on Flipkart', () => {
    const meeshoCod = analyzePageGeometry(buildMeeshoIgstFixture(), A4_W, A4_H, 'label-invoice');
    expect(meeshoCod.paymentType).toBe('cod');

    const meeshoPrepaidItems = buildMeeshoIgstFixture().map((item) =>
      item.str.startsWith('COD:')
        ? { ...item, str: 'Prepaid: Do not collect cash' }
        : item
    );
    const meeshoPrepaid = analyzePageGeometry(meeshoPrepaidItems, A4_W, A4_H, 'label-invoice');
    expect(meeshoPrepaid.paymentType).toBe('prepaid');

    const flipkartSplitTax = buildFlipkartFixture().filter((item) => item.str !== 'Tax Invoice');
    flipkartSplitTax.push(t('COD', 340, 760, 26, 9), t('Tax', 40, 380, 22, 12), t('Invoice', 65, 380, 42, 12));
    const parsedFlipkart = analyzePageGeometry(flipkartSplitTax, A4_W, A4_H, 'label-invoice');
    expect(parsedFlipkart.platform).toBe('flipkart');
    expect(parsedFlipkart.paymentType).toBe('cod');
    expect(parsedFlipkart.cropBox.y).toBeGreaterThan(380);
  });

  it('parsePdfFile configures workerSrc, transforms items, assigns language & preserves buffer', async () => {
    const page1Items = buildMeeshoIgstFixture().map((item) => ({
      str: item.str,
      transform: [1, 0, 0, 1, item.x, item.y],
      width: item.width,
      height: item.height,
    }));
    const page2Items = buildFlipkartFixture().map((item) => ({
      str: item.str,
      transform: [1, 0, 0, 1, item.x, item.y],
      width: item.width,
      height: 0, // exercise fallback height || 10
    }));

    const destroy = vi.fn().mockResolvedValue(undefined);
    const getPage = vi.fn(async (num: number) => ({
      getViewport: () => ({ width: A4_W, height: A4_H }),
      getTextContent: async () => ({
        items: num === 1 ? page1Items : page2Items,
      }),
    }));

    mockGetDocument.mockReturnValue({
      promise: Promise.resolve({
        numPages: 2,
        getPage,
        destroy,
      }),
    });

    const buffer = new ArrayBuffer(16);
    const pages = await parsePdfFile(buffer, 'batch.pdf', 'file-1', 'label-invoice');

    expect(mockGlobalWorkerOptions.workerSrc).toBe('/pdf.worker.min.mjs');
    expect(buffer.byteLength).toBe(16);
    expect(pages).toHaveLength(2);

    expect(pages[0]).toMatchObject({
      id: 'file-1-p0',
      fileId: 'file-1',
      fileName: 'batch.pdf',
      pageIndex: 0,
      platform: 'meesho',
      state: 'Tamil Nadu',
      language: 'ta',
    });
    expect(pages[0].messageIndex).toBeGreaterThanOrEqual(0);

    expect(pages[1]).toMatchObject({
      id: 'file-1-p1',
      fileId: 'file-1',
      fileName: 'batch.pdf',
      pageIndex: 1,
      platform: 'flipkart',
      state: 'West Bengal',
      language: 'bn',
    });
    expect(destroy).toHaveBeenCalledTimes(1);
  });
});
