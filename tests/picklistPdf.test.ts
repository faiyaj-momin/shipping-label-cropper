import { describe, expect, it, vi } from 'vitest';
import { PDFDocument, PDFPage } from 'pdf-lib';
import { buildPicklistPdf } from '@/lib/picklistPdf';
import type { ParsedLabelPage } from '@/types/label';

function makeLabel(index: number, sku: string, qty: number): ParsedLabelPage {
  return {
    id: `l-${index}`,
    fileId: 'f1',
    fileName: 'batch.pdf',
    pageIndex: index,
    platform: 'meesho',
    cropBox: { x: 20, y: 200, width: 555, height: 610 },
    pageWidth: 595,
    pageHeight: 842,
    skus: [{ sku, qty }],
    totalQty: qty,
    isMultiSku: false,
    state: 'West Bengal',
    language: 'bn',
    messageIndex: 0,
    courier: 'Valmo',
    paymentType: 'cod',
    orderId: `ORD-${index}`,
  };
}

describe('picklistPdf', () => {
  it('generates standalone picklist PDF matching 4x6, 4x4, and A4 sizes and paginates long lists', async () => {
    const manyLabels = Array.from({ length: 30 }, (_, i) =>
      makeLabel(i, `SKU_ITEM_${i + 1}`, (i % 3) + 1)
    );

    const pdf4x6 = await buildPicklistPdf(manyLabels, '4x6');
    const doc4x6 = await PDFDocument.load(pdf4x6);
    expect(doc4x6.getPageCount()).toBeGreaterThanOrEqual(2);
    expect(doc4x6.getPage(0).getSize()).toEqual({ width: 288, height: 432 });

    const pdf4x4 = await buildPicklistPdf(manyLabels.slice(0, 4), '4x4');
    const doc4x4 = await PDFDocument.load(pdf4x4);
    expect(doc4x4.getPage(0).getSize()).toEqual({ width: 288, height: 288 });

    const pdfA4 = await buildPicklistPdf(manyLabels.slice(0, 4), 'a4-4up');
    const docA4 = await PDFDocument.load(pdfA4);
    expect(docA4.getPage(0).getSize()).toEqual({ width: 595, height: 842 });
  });

  it('rejects empty label lists', async () => {
    await expect(buildPicklistPdf([], '4x6')).rejects.toThrow(/no labels/i);
  });

  it('uses ASCII separator between multiple couriers without ? replacement', async () => {
    const labels = [
      { ...makeLabel(0, 'SKU_A', 1), courier: 'Valmo' },
      { ...makeLabel(1, 'SKU_B', 2), courier: 'Delhivery' },
    ];
    const drawTextSpy = vi.spyOn(PDFPage.prototype, 'drawText');
    try {
      await buildPicklistPdf(labels, '4x6');
      const courierLine = drawTextSpy.mock.calls
        .map((c) => String(c[0]))
        .find((t) => t.startsWith('Couriers:'));
      expect(courierLine).toBeDefined();
      expect(courierLine).toContain('|');
      expect(courierLine).not.toContain('?');
    } finally {
      drawTextSpy.mockRestore();
    }
  });
});
