import { describe, it, expect, vi } from 'vitest';
import { PDFDocument, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import {
  PAGE_WIDTH_PT,
  PAGE_HEIGHT_PT,
  computeLabelPlacement,
  composeThermalPdf,
  fitSkuStampText,
} from '@/lib/pdfComposer';
import { FOOTER_HEIGHT_PX, FOOTER_WIDTH_PX } from '@/lib/footerCanvas';
import type { CropSettings, ParsedLabelPage } from '@/types/label';

// Valid 1x1 RGBA PNG bytes for real pdf-lib embedPng verification.
const ONE_BY_ONE_PNG_BYTES = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  )
);

function makeSettings(overrides: Partial<CropSettings> = {}): CropSettings {
  return {
    meeshoMode: 'label-invoice',
    paperSize: '4x6',
    sortMode: 'sku-asc',
    skuStampEnabled: true,
    qtyBadgeEnabled: true,
    includePicklistPage: false,
    footerEnabled: true,
    shopName: 'Ananya Crafts',
    rating: 4.8,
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

function makeLabel(overrides: Partial<ParsedLabelPage> = {}): ParsedLabelPage {
  return {
    id: overrides.id ?? 'label-1',
    fileId: overrides.fileId ?? 'file-1',
    fileName: overrides.fileName ?? 'labels.pdf',
    pageIndex: overrides.pageIndex ?? 0,
    platform: overrides.platform ?? 'meesho',
    cropBox: overrides.cropBox ?? { x: 20, y: 212, width: 555, height: 610 },
    pageWidth: overrides.pageWidth ?? 595,
    pageHeight: overrides.pageHeight ?? 842,
    skus: overrides.skus ?? [{ sku: 'KURTA-RED-M', qty: 1 }],
    totalQty: overrides.totalQty ?? 1,
    isMultiSku: overrides.isMultiSku ?? false,
    state: overrides.state ?? 'West Bengal',
    language: overrides.language ?? 'bn',
    messageIndex: overrides.messageIndex ?? 0,
    courier: overrides.courier ?? 'Delhivery',
    paymentType: overrides.paymentType ?? 'cod',
    orderId: overrides.orderId ?? 'ORD-1001',
  };
}

async function createSyntheticA4PdfBuffer(): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create();

  // Page 0: Meesho-sized top box (595 x 842 pt) with vector border + bar lines
  const meeshoPage = doc.addPage([595, 842]);
  meeshoPage.drawRectangle({
    x: 20,
    y: 200,
    width: 555,
    height: 620,
    borderColor: rgb(0, 0, 0),
    borderWidth: 2,
  });
  meeshoPage.drawRectangle({
    x: 80,
    y: 520,
    width: 4,
    height: 50,
    color: rgb(0, 0, 0),
  });
  meeshoPage.drawText('Meesho Synthetic Label', { x: 40, y: 780, size: 14 });

  // Page 1: Flipkart-sized centered top box (595 x 842 pt) with vector barcode bar
  const flipkartPage = doc.addPage([595, 842]);
  flipkartPage.drawRectangle({
    x: 155,
    y: 390,
    width: 285,
    height: 420,
    borderColor: rgb(0, 0, 0),
    borderWidth: 2,
  });
  flipkartPage.drawRectangle({
    x: 210,
    y: 620,
    width: 6,
    height: 48,
    color: rgb(0, 0, 0),
  });
  flipkartPage.drawText('Flipkart Synthetic Label', { x: 175, y: 775, size: 12 });

  const bytes = await doc.save();
  return bytes.slice().buffer;
}

describe('computeLabelPlacement', () => {
  it('exports exact 4x6 inch page dimensions in points', () => {
    expect(PAGE_WIDTH_PT).toBe(288);
    expect(PAGE_HEIGHT_PT).toBe(432);
  });

  it('keeps tall cropBox (555x640) and footer inside 276pt width, non-overlapping, and above skuStampPos', () => {
    const aspect = FOOTER_WIDTH_PX / FOOTER_HEIGHT_PX;
    const placement = computeLabelPlacement(
      { x: 20, y: 190, width: 555, height: 640 },
      true,
      aspect
    );

    expect(placement.skuStampPos).toEqual({ x: 14, y: 8 });
    expect(placement.footerRect).not.toBeNull();

    const { labelRect, footerRect, skuStampPos } = placement;
    expect(labelRect.width).toBeLessThanOrEqual(276 + 1e-6);
    expect(labelRect.x).toBeGreaterThanOrEqual(6 - 1e-6);
    expect(labelRect.x + labelRect.width).toBeLessThanOrEqual(282 + 1e-6);
    expect(labelRect.y + labelRect.height).toBeCloseTo(426, 6);
    expect(labelRect.x).toBeCloseTo((288 - labelRect.width) / 2, 6);

    expect(footerRect!.x).toBe(6);
    expect(footerRect!.width).toBe(276);
    expect(footerRect!.height).toBeCloseTo(276 / aspect, 6);
    expect(footerRect!.y).toBeCloseTo(labelRect.y - 6 - footerRect!.height, 6);

    // No overlap between label and footer, and footer sits cleanly above the 22pt stamp strip.
    expect(footerRect!.y + footerRect!.height).toBeLessThanOrEqual(labelRect.y - 6 + 1e-6);
    expect(footerRect!.y).toBeGreaterThanOrEqual(22 - 1e-6);
    expect(footerRect!.y).toBeGreaterThan(skuStampPos.y);
  });

  it('uses full 404pt printable height and returns null footerRect when hasFooter is false', () => {
    const placement = computeLabelPlacement(
      { x: 155, y: 390, width: 285, height: 420 },
      false
    );

    expect(placement.footerRect).toBeNull();
    expect(placement.skuStampPos).toEqual({ x: 14, y: 8 });
    expect(placement.labelRect.width).toBeLessThanOrEqual(276 + 1e-6);
    expect(placement.labelRect.height).toBeCloseTo(404, 6);
    expect(placement.labelRect.y).toBeCloseTo(22, 6);
    expect(placement.labelRect.y + placement.labelRect.height).toBeCloseTo(426, 6);
    expect(placement.labelRect.x).toBeCloseTo((288 - placement.labelRect.width) / 2, 6);
  });

  it('adapts footer height to custom footerAspectRatio without distortion', () => {
    const placement = computeLabelPlacement(
      { x: 0, y: 0, width: 400, height: 300 },
      true,
      1
    );

    expect(placement.footerRect).not.toBeNull();
    expect(placement.footerRect!.width).toBe(276);
    expect(placement.footerRect!.height).toBe(276);
    expect(placement.labelRect.y).toBeGreaterThanOrEqual(
      placement.footerRect!.y + placement.footerRect!.height + 6 - 1e-6
    );
    expect(placement.footerRect!.y).toBeGreaterThanOrEqual(22 - 1e-6);
  });
});

describe('composeThermalPdf', () => {
  it('rejects with validation error when footerEnabled is true and shopName is blank', async () => {
    const pdfBuf = await createSyntheticA4PdfBuffer();
    const sourceFiles = new Map([['file-1', pdfBuf]]);
    const labels = [makeLabel()];
    const footerRenderer = vi.fn(async () => ONE_BY_ONE_PNG_BYTES);

    await expect(
      composeThermalPdf(
        sourceFiles,
        labels,
        makeSettings({ footerEnabled: true, shopName: '  ' }),
        footerRenderer
      )
    ).rejects.toThrow('Please enter your Shop Name or turn off the Shop Name & Rating Footer.');

    expect(footerRenderer).not.toHaveBeenCalled();
  });

  it('rejects when orderedLabels is empty', async () => {
    const sourceFiles = new Map<string, ArrayBuffer>();
    const footerRenderer = vi.fn(async () => ONE_BY_ONE_PNG_BYTES);

    await expect(
      composeThermalPdf(sourceFiles, [], makeSettings(), footerRenderer)
    ).rejects.toThrow(/no labels/i);
  });

  it('composes a valid 4x6 PDF with footerEnabled true using real 1x1 PNG bytes', async () => {
    const pdfBuf = await createSyntheticA4PdfBuffer();
    const sourceFiles = new Map([['file-1', pdfBuf]]);
    const labels = [
      makeLabel({
        id: 'meesho-1',
        fileId: 'file-1',
        pageIndex: 0,
        platform: 'meesho',
        cropBox: { x: 20, y: 200, width: 555, height: 620 },
        skus: [{ sku: 'SKU-ALPHA-1', qty: 2 }],
        totalQty: 2,
      }),
      makeLabel({
        id: 'flipkart-1',
        fileId: 'file-1',
        pageIndex: 1,
        platform: 'flipkart',
        cropBox: { x: 155, y: 390, width: 285, height: 420 },
        skus: [{ sku: 'SKU-BETA-2', qty: 1 }],
        totalQty: 1,
      }),
    ];
    const footerRenderer = vi.fn(async () => ONE_BY_ONE_PNG_BYTES);

    const outBytes = await composeThermalPdf(
      sourceFiles,
      labels,
      makeSettings({ footerEnabled: true, shopName: 'Ananya Crafts' }),
      footerRenderer
    );

    expect(footerRenderer).toHaveBeenCalledTimes(2);
    expect(footerRenderer).toHaveBeenNthCalledWith(1, labels[0]);
    expect(footerRenderer).toHaveBeenNthCalledWith(2, labels[1]);

    const loaded = await PDFDocument.load(outBytes);
    expect(loaded.getPageCount()).toBe(2);
    for (const page of loaded.getPages()) {
      const { width, height } = page.getSize();
      expect(width).toBe(288);
      expect(height).toBe(432);
    }
  });

  it('composes a valid 4x6 PDF with footerEnabled false and skips footerRenderer', async () => {
    const pdfBuf = await createSyntheticA4PdfBuffer();
    const sourceFiles = new Map([['file-1', pdfBuf]]);
    const labels = [
      makeLabel({
        id: 'meesho-1',
        fileId: 'file-1',
        pageIndex: 0,
        platform: 'meesho',
        cropBox: { x: 20, y: 200, width: 555, height: 620 },
      }),
      makeLabel({
        id: 'flipkart-1',
        fileId: 'file-1',
        pageIndex: 1,
        platform: 'flipkart',
        cropBox: { x: 155, y: 390, width: 285, height: 420 },
      }),
    ];
    const footerRenderer = vi.fn(async () => ONE_BY_ONE_PNG_BYTES);

    const outBytes = await composeThermalPdf(
      sourceFiles,
      labels,
      makeSettings({ footerEnabled: false, shopName: '   ' }),
      footerRenderer
    );

    expect(footerRenderer).not.toHaveBeenCalled();

    const loaded = await PDFDocument.load(outBytes);
    expect(loaded.getPageCount()).toBe(2);
    for (const page of loaded.getPages()) {
      const { width, height } = page.getSize();
      expect(width).toBe(288);
      expect(height).toBe(432);
    }
  });

  it('clamps out-of-bounds cropBox, falls back for degenerate cropBox, sanitizes non-WinAnsi SKU chars, and loads each fileId once', async () => {
    const pdfBuf1 = await createSyntheticA4PdfBuffer();
    const pdfBuf2 = await createSyntheticA4PdfBuffer();
    const sourceFiles = new Map([
      ['file-1', pdfBuf1],
      ['file-2', pdfBuf2],
    ]);
    const labels = [
      makeLabel({
        id: 'oob-1',
        fileId: 'file-1',
        pageIndex: 0,
        cropBox: { x: -50, y: -20, width: 900, height: 1000 },
        skus: [{ sku: 'KURTA-বাংলা-1', qty: 1 }],
      }),
      makeLabel({
        id: 'degen-2',
        fileId: 'file-1',
        pageIndex: 1,
        cropBox: { x: 100, y: 100, width: 0, height: -5 },
        skus: [{ sku: 'OK-SKU', qty: 3 }],
      }),
      makeLabel({
        id: 'second-file-3',
        fileId: 'file-2',
        pageIndex: 0,
        cropBox: { x: 20, y: 200, width: 555, height: 620 },
      }),
    ];

    const loadSpy = vi.spyOn(PDFDocument, 'load');
    try {
      const outBytes = await composeThermalPdf(
        sourceFiles,
        labels,
        makeSettings({ footerEnabled: false, skuStampEnabled: true }),
        async () => ONE_BY_ONE_PNG_BYTES
      );

      expect(loadSpy).toHaveBeenCalledTimes(2);
      const loaded = await PDFDocument.load(outBytes);
      expect(loaded.getPageCount()).toBe(3);
      for (const page of loaded.getPages()) {
        expect(page.getSize()).toEqual({ width: 288, height: 432 });
      }
    } finally {
      loadSpy.mockRestore();
    }
  });

  it('shrinks and truncates wide uppercase SKU stamps to stay within the 268pt right safe margin', async () => {
    const pdfBuf = await createSyntheticA4PdfBuffer();
    const sourceFiles = new Map([['file-1', pdfBuf]]);
    const wideASku = 'A'.repeat(42);
    const wideWSku = 'W'.repeat(45);
    const labels = [
      makeLabel({
        id: 'wide-a',
        fileId: 'file-1',
        pageIndex: 0,
        skus: [{ sku: wideASku, qty: 1 }],
        totalQty: 1,
      }),
      makeLabel({
        id: 'wide-w',
        fileId: 'file-1',
        pageIndex: 1,
        skus: [{ sku: wideWSku, qty: 1 }],
        totalQty: 1,
      }),
    ];

    const drawTextSpy = vi.spyOn(PDFPage.prototype, 'drawText');
    try {
      const outBytes = await composeThermalPdf(
        sourceFiles,
        labels,
        makeSettings({ footerEnabled: false, skuStampEnabled: true }),
        async () => ONE_BY_ONE_PNG_BYTES
      );

      expect(drawTextSpy).toHaveBeenCalledTimes(2);

      // Verify both rendered SKU stamps fit inside [14, 282] (268pt available width).
      const [firstCall, secondCall] = drawTextSpy.mock.calls;
      const [firstText, firstOpts] = firstCall;
      const [secondText, secondOpts] = secondCall;

      expect(firstText).toBe(`SKU: ${wideASku} (Qty: 1)`);
      expect(firstOpts?.size).toBeLessThan(8.5);
      expect(firstOpts?.size).toBeGreaterThanOrEqual(6.5);
      expect(firstOpts?.font?.widthOfTextAtSize(firstText, firstOpts.size!)).toBeLessThanOrEqual(
        268
      );

      expect(secondText.endsWith('...')).toBe(true);
      expect(secondOpts?.size).toBe(6.5);
      expect(
        secondOpts?.font?.widthOfTextAtSize(secondText, secondOpts.size!)
      ).toBeLessThanOrEqual(268);

      const loaded = await PDFDocument.load(outBytes);
      expect(loaded.getPageCount()).toBe(2);
      for (const page of loaded.getPages()) {
        expect(page.getSize()).toEqual({ width: 288, height: 432 });
      }
    } finally {
      drawTextSpy.mockRestore();
    }
  });
});

describe('fitSkuStampText', () => {
  it('keeps 8.5pt for normal stamps, steps down for wide A stamps, truncates ultra-wide W stamps at 6.5pt, and handles tiny budgets', async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.HelveticaBold);

    const shortFit = fitSkuStampText('SKU: KURTA-RED-M (Qty: 1)', font);
    expect(shortFit.text).toBe('SKU: KURTA-RED-M (Qty: 1)');
    expect(shortFit.fontSize).toBe(8.5);
    expect(shortFit.width).toBeLessThanOrEqual(268);

    const wideAStamp = `SKU: ${'A'.repeat(42)} (Qty: 1)`;
    expect(font.widthOfTextAtSize(wideAStamp, 8.5)).toBeGreaterThan(268);
    const wideAFit = fitSkuStampText(wideAStamp, font);
    expect(wideAFit.text).toBe(wideAStamp);
    expect(wideAFit.fontSize).toBe(7);
    expect(wideAFit.width).toBeLessThanOrEqual(268);
    expect(font.widthOfTextAtSize(wideAFit.text, wideAFit.fontSize)).toBeLessThanOrEqual(268);

    const wideWStamp = `SKU: ${'W'.repeat(45)} (Qty: 1)`;
    expect(font.widthOfTextAtSize(wideWStamp, 6.5)).toBeGreaterThan(268);
    const wideWFit = fitSkuStampText(wideWStamp, font);
    expect(wideWFit.fontSize).toBe(6.5);
    expect(wideWFit.text.endsWith('...')).toBe(true);
    expect(wideWFit.width).toBeLessThanOrEqual(268);
    expect(font.widthOfTextAtSize(wideWFit.text, wideWFit.fontSize)).toBeLessThanOrEqual(268);

    const nonAsciiFit = fitSkuStampText('SKU: KURTA-বাংলা-1 (Qty: 1)', font);
    expect(nonAsciiFit.text).toBe('SKU: KURTA-?????-1 (Qty: 1)');
    expect(nonAsciiFit.width).toBeLessThanOrEqual(268);

    const tinyFit = fitSkuStampText('SKU: ABC', font, 4);
    expect(tinyFit).toEqual({ text: '', fontSize: 6.5, width: 0 });
  });
});

describe('composeThermalPdf v2 paper sizes, QTY badge, and picklist page', () => {
  it('supports 4x4 thermal pages, A4 4-up 2x2 grid, QTY > 1 badge, and prepending Picklist as Page 1', async () => {
    const buffer = await createSyntheticA4PdfBuffer();
    const sourceFiles = new Map<string, ArrayBuffer>([['file-1', buffer]]);
    const labels = [
      makeLabel({ id: 'l1', pageIndex: 0, totalQty: 3, skus: [{ sku: 'SKU_1', qty: 3 }] }),
      makeLabel({ id: 'l2', pageIndex: 1, totalQty: 1, skus: [{ sku: 'SKU_2', qty: 1 }] }),
      makeLabel({ id: 'l3', pageIndex: 0, totalQty: 2, skus: [{ sku: 'SKU_3', qty: 2 }] }),
      makeLabel({ id: 'l4', pageIndex: 1, totalQty: 1, skus: [{ sku: 'SKU_4', qty: 1 }] }),
      makeLabel({ id: 'l5', pageIndex: 0, totalQty: 1, skus: [{ sku: 'SKU_5', qty: 1 }] }),
    ];

    const drawTextSpy = vi.spyOn(PDFPage.prototype, 'drawText');
    try {
      const bytes4x4 = await composeThermalPdf(
        sourceFiles,
        labels.slice(0, 2),
        makeSettings({
          paperSize: '4x4',
          includePicklistPage: true,
          qtyBadgeEnabled: true,
          footerEnabled: false,
        }),
        async () => ONE_BY_ONE_PNG_BYTES
      );
      const doc4x4 = await PDFDocument.load(bytes4x4);
      expect(doc4x4.getPageCount()).toBe(3);
      for (const page of doc4x4.getPages()) {
        expect(page.getSize()).toEqual({ width: 288, height: 288 });
      }
      expect(drawTextSpy.mock.calls.some((c) => c[0] === 'QTY: 3')).toBe(true);
      expect(drawTextSpy.mock.calls.some((c) => c[0] === 'QTY: 1')).toBe(false);
    } finally {
      drawTextSpy.mockRestore();
    }

    const bytesA4 = await composeThermalPdf(
      sourceFiles,
      labels,
      makeSettings({
        paperSize: 'a4-4up',
        includePicklistPage: false,
        footerEnabled: true,
      }),
      async () => ONE_BY_ONE_PNG_BYTES
    );
    const docA4 = await PDFDocument.load(bytesA4);
    expect(docA4.getPageCount()).toBe(2);
    for (const page of docA4.getPages()) {
      expect(page.getSize()).toEqual({ width: 595, height: 842 });
    }
  });
});
