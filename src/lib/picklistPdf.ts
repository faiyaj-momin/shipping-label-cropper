import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { buildPicklistSummary } from '@/lib/labelSort';
import type { PaperSize, ParsedLabelPage } from '@/types/label';

function sanitizeAscii(text: string): string {
  return text.replace(/[\r\n\t]+/g, ' ').replace(/[^\x20-\x7E]/g, '?');
}

function getPicklistPageDimensions(paperSize: PaperSize): { width: number; height: number } {
  if (paperSize === '4x4') {
    return { width: 288, height: 288 };
  }
  if (paperSize === 'a4-4up') {
    return { width: 595, height: 842 };
  }
  return { width: 288, height: 432 };
}

function truncateTextToWidth(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string {
  const safe = sanitizeAscii(text);
  if (font.widthOfTextAtSize(safe, fontSize) <= maxWidth) {
    return safe;
  }
  const ellipsis = '...';
  let end = safe.length;
  while (end > 0) {
    const candidate = `${safe.slice(0, end).trimEnd()}${ellipsis}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      return candidate;
    }
    end -= 1;
  }
  return ellipsis;
}

function drawPicklistHeader(
  page: PDFPage,
  width: number,
  height: number,
  fontBold: PDFFont,
  fontRegular: PDFFont,
  title: string,
  subtitle: string
): number {
  const margin = 14;
  let cursorY = height - 22;

  page.drawText(title, {
    x: margin,
    y: cursorY,
    size: width > 400 ? 14 : 11,
    font: fontBold,
    color: rgb(0, 0, 0),
  });
  cursorY -= width > 400 ? 16 : 13;

  page.drawText(truncateTextToWidth(subtitle, fontRegular, width > 400 ? 9.5 : 7.5, width - margin * 2), {
    x: margin,
    y: cursorY,
    size: width > 400 ? 9.5 : 7.5,
    font: fontRegular,
    color: rgb(0.25, 0.25, 0.25),
  });
  cursorY -= 8;

  page.drawLine({
    start: { x: margin, y: cursorY },
    end: { x: width - margin, y: cursorY },
    thickness: 1,
    color: rgb(0, 0, 0),
  });

  return cursorY - 12;
}

/**
 * Appends one or more vector Picklist Summary pages to an existing PDFDocument.
 */
export async function composePicklistPages(
  outDoc: PDFDocument,
  labels: ParsedLabelPage[],
  paperSize: PaperSize
): Promise<void> {
  if (labels.length === 0) {
    return;
  }

  const { width, height } = getPicklistPageDimensions(paperSize);
  const summary = buildPicklistSummary(labels);
  const fontBold = await outDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await outDoc.embedFont(StandardFonts.Helvetica);
  const isWide = width > 400;
  const margin = 14;
  const rowHeight = isWide ? 18 : 14;
  const fontSize = isWide ? 9.5 : 7.8;

  let page = outDoc.addPage([width, height]);
  const summaryLine = `Orders: ${summary.totalOrders}  |  Total Pcs: ${summary.totalPieces}  |  Multi-SKU: ${summary.multiSkuCount}  |  COD: ${summary.codCount}  |  Prepaid: ${summary.prepaidCount}`;
  let y = drawPicklistHeader(
    page,
    width,
    height,
    fontBold,
    fontRegular,
    'PACKING PICKLIST SUMMARY',
    summaryLine
  );

  // Courier breakdown strip (ASCII separator so sanitizeAscii never emits '?')
  const courierText = summary.courierBreakdown
    .map((c) => `${c.courier}: ${c.orders} (${c.pieces} pcs)`)
    .join('  |  ');
  const courierLabel = truncateTextToWidth(
    `Couriers: ${courierText}`,
    fontRegular,
    isWide ? 9 : 7.2,
    width - margin * 2
  );
  page.drawText(courierLabel, {
    x: margin,
    y,
    size: isWide ? 9 : 7.2,
    font: fontRegular,
    color: rgb(0.15, 0.15, 0.15),
  });
  y -= 14;

  const drawTableColumns = (targetPage: PDFPage, rowY: number): number => {
    targetPage.drawRectangle({
      x: margin,
      y: rowY - 3,
      width: width - margin * 2,
      height: rowHeight,
      color: rgb(0.1, 0.1, 0.1),
    });
    targetPage.drawText('SKU ID', {
      x: margin + 5,
      y: rowY + 2,
      size: fontSize,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    targetPage.drawText('ORD', {
      x: width - margin - (isWide ? 110 : 68),
      y: rowY + 2,
      size: fontSize,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    targetPage.drawText('QTY', {
      x: width - margin - (isWide ? 48 : 30),
      y: rowY + 2,
      size: fontSize,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    return rowY - rowHeight - 2;
  };

  y = drawTableColumns(page, y);
  const skuMaxW = width - margin * 2 - (isWide ? 124 : 78);

  for (let i = 0; i < summary.skuRows.length; i += 1) {
    if (y < 22) {
      page = outDoc.addPage([width, height]);
      y = drawPicklistHeader(
        page,
        width,
        height,
        fontBold,
        fontRegular,
        'PACKING PICKLIST (CONT.)',
        summaryLine
      );
      y = drawTableColumns(page, y);
    }

    const row = summary.skuRows[i];
    if (i % 2 === 1) {
      page.drawRectangle({
        x: margin,
        y: y - 3,
        width: width - margin * 2,
        height: rowHeight,
        color: rgb(0.95, 0.95, 0.95),
      });
    }

    const skuDisplay = truncateTextToWidth(
      row.hasMultiSku ? `${row.sku} *` : row.sku,
      fontBold,
      fontSize,
      skuMaxW
    );
    page.drawText(skuDisplay, {
      x: margin + 5,
      y: y + 2,
      size: fontSize,
      font: fontBold,
      color: rgb(0, 0, 0),
    });
    page.drawText(String(row.orders), {
      x: width - margin - (isWide ? 105 : 64),
      y: y + 2,
      size: fontSize,
      font: fontRegular,
      color: rgb(0, 0, 0),
    });
    page.drawText(String(row.totalQty), {
      x: width - margin - (isWide ? 45 : 28),
      y: y + 2,
      size: fontSize,
      font: fontBold,
      color: rgb(0, 0, 0),
    });

    y -= rowHeight;
  }
}

/**
 * Generates a standalone Picklist Summary PDF matching the selected paper format.
 */
export async function buildPicklistPdf(
  labels: ParsedLabelPage[],
  paperSize: PaperSize
): Promise<Uint8Array> {
  if (labels.length === 0) {
    throw new Error('No labels available to generate picklist.');
  }
  const doc = await PDFDocument.create();
  await composePicklistPages(doc, labels, paperSize);
  return await doc.save();
}
