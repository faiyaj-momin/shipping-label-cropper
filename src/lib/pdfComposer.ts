import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import { FOOTER_HEIGHT_PX, FOOTER_WIDTH_PX } from '@/lib/footerCanvas';
import { formatBottomLeftSkuStamp, validateCropSettings } from '@/lib/labelSort';
import { composePicklistPages } from '@/lib/picklistPdf';
import type { CropBox, CropSettings, PaperSize, ParsedLabelPage } from '@/types/label';

export const PAGE_WIDTH_PT = 288;
export const PAGE_HEIGHT_PT = 432;

export const PAPER_DIMENSIONS: Record<PaperSize, { width: number; height: number }> = {
  '4x6': { width: 288, height: 432 },
  '4x4': { width: 288, height: 288 },
  'a4-4up': { width: 595, height: 842 },
};

const OUTER_MARGIN_PT = 6;
const BOTTOM_STAMP_STRIP_PT = 22;
const LABEL_FOOTER_GAP_PT = 6;
const SKU_STAMP_X_PT = 14;
const SKU_STAMP_Y_PT = 8;
const SKU_STAMP_FONT_SIZE_PT = 8.5;
const SKU_STAMP_MIN_FONT_SIZE_PT = 6.5;
const SKU_STAMP_FONT_STEP_PT = 0.5;
const SKU_STAMP_MAX_WIDTH_PT = PAGE_WIDTH_PT - SKU_STAMP_X_PT - OUTER_MARGIN_PT;
const QTY_BADGE_RESERVED_PT = 58;
const DEFAULT_FOOTER_ASPECT_RATIO = FOOTER_WIDTH_PX / FOOTER_HEIGHT_PX;

export interface PlacementRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LabelPlacement {
  labelRect: PlacementRect;
  footerRect: PlacementRect | null;
  skuStampPos: { x: number; y: number };
  skuStampMaxWidth: number;
  qtyBadgeRect: PlacementRect | null;
}

interface PdfBoundingBox {
  left: number;
  bottom: number;
  right: number;
  top: number;
}

function clampBoundingBox(
  cropBox: CropBox,
  srcWidth: number,
  srcHeight: number
): PdfBoundingBox {
  const fallback: PdfBoundingBox = {
    left: 0,
    bottom: 0,
    right: srcWidth,
    top: srcHeight,
  };

  if (
    !Number.isFinite(cropBox.x) ||
    !Number.isFinite(cropBox.y) ||
    !Number.isFinite(cropBox.width) ||
    !Number.isFinite(cropBox.height) ||
    cropBox.width <= 0 ||
    cropBox.height <= 0
  ) {
    return fallback;
  }

  const left = Math.min(Math.max(cropBox.x, 0), srcWidth);
  const bottom = Math.min(Math.max(cropBox.y, 0), srcHeight);
  const right = Math.min(Math.max(cropBox.x + cropBox.width, 0), srcWidth);
  const top = Math.min(Math.max(cropBox.y + cropBox.height, 0), srcHeight);

  if (right <= left || top <= bottom) {
    return fallback;
  }

  return { left, bottom, right, top };
}

function sanitizeWinAnsiAscii(text: string): string {
  return text.replace(/[\r\n\t]+/g, ' ').replace(/[^\x20-\x7E]/g, '?');
}

export interface FittedSkuStamp {
  text: string;
  fontSize: number;
  width: number;
}

/**
 * Fits a SKU stamp string within `maxWidthPt` (default 268 pt, keeping a 6 pt
 * right safe margin from `x = 14 pt` on a `288 pt` page) by stepping down from
 * `8.5 pt` to `6.5 pt`, then truncating with `'...'` if it still overflows.
 */
export function fitSkuStampText(
  text: string,
  font: PDFFont,
  maxWidthPt = SKU_STAMP_MAX_WIDTH_PT,
  preferredSizePt = SKU_STAMP_FONT_SIZE_PT,
  minSizePt = SKU_STAMP_MIN_FONT_SIZE_PT,
  stepPt = SKU_STAMP_FONT_STEP_PT
): FittedSkuStamp {
  const safeText = sanitizeWinAnsiAscii(text);
  const effectiveMaxWidth = Math.max(0, maxWidthPt);
  const safeStep = Number.isFinite(stepPt) && stepPt > 0 ? stepPt : SKU_STAMP_FONT_STEP_PT;
  const safeMinSize =
    Number.isFinite(minSizePt) && minSizePt > 0 ? minSizePt : SKU_STAMP_MIN_FONT_SIZE_PT;
  const safePreferredSize =
    Number.isFinite(preferredSizePt) && preferredSizePt >= safeMinSize
      ? preferredSizePt
      : safeMinSize;

  for (let size = safePreferredSize; size >= safeMinSize - 1e-9; size -= safeStep) {
    const roundedSize = Math.round(size * 100) / 100;
    const width = font.widthOfTextAtSize(safeText, roundedSize);
    if (width <= effectiveMaxWidth) {
      return { text: safeText, fontSize: roundedSize, width };
    }
  }

  const ellipsis = '...';
  const ellipsisWidth = font.widthOfTextAtSize(ellipsis, safeMinSize);
  if (ellipsisWidth > effectiveMaxWidth) {
    return { text: '', fontSize: safeMinSize, width: 0 };
  }

  let end = safeText.length;
  while (end > 0) {
    const candidate = `${safeText.slice(0, end).trimEnd()}${ellipsis}`;
    const candidateWidth = font.widthOfTextAtSize(candidate, safeMinSize);
    if (candidateWidth <= effectiveMaxWidth) {
      return { text: candidate, fontSize: safeMinSize, width: candidateWidth };
    }
    end -= 1;
  }

  return { text: ellipsis, fontSize: safeMinSize, width: ellipsisWidth };
}

/**
 * Computes non-overlapping placement rectangles in PDF bottom-left coordinates
 * within an arbitrary cell `(originX, originY, cellWidth, cellHeight)`.
 */
export function computeCellPlacement(
  cropBox: CropBox,
  cellWidth: number,
  cellHeight: number,
  hasFooter: boolean,
  footerAspectRatio = DEFAULT_FOOTER_ASPECT_RATIO,
  hasQtyBadge = false,
  originX = 0,
  originY = 0
): LabelPlacement {
  const printableWidth = Math.max(40, cellWidth - OUTER_MARGIN_PT * 2);
  const printableTop = originY + cellHeight - OUTER_MARGIN_PT;
  const printableHeight = Math.max(40, cellHeight - OUTER_MARGIN_PT - BOTTOM_STAMP_STRIP_PT);

  const safeCropWidth =
    Number.isFinite(cropBox.width) && cropBox.width > 0 ? cropBox.width : printableWidth;
  const safeCropHeight =
    Number.isFinite(cropBox.height) && cropBox.height > 0 ? cropBox.height : printableHeight;

  const skuStampPos = { x: originX + SKU_STAMP_X_PT, y: originY + SKU_STAMP_Y_PT };
  const baseStampMaxW = cellWidth - SKU_STAMP_X_PT - OUTER_MARGIN_PT;
  const skuStampMaxWidth = hasQtyBadge
    ? Math.max(40, baseStampMaxW - QTY_BADGE_RESERVED_PT)
    : baseStampMaxW;
  const qtyBadgeRect: PlacementRect | null = hasQtyBadge
    ? {
        x: originX + cellWidth - OUTER_MARGIN_PT - 50,
        y: originY + 5,
        width: 50,
        height: 13.5,
      }
    : null;

  if (hasFooter) {
    const safeAspect =
      Number.isFinite(footerAspectRatio) && footerAspectRatio > 0
        ? footerAspectRatio
        : DEFAULT_FOOTER_ASPECT_RATIO;
    const footerWidth = printableWidth;
    const footerHeight = footerWidth / safeAspect;
    const availableLabelHeight = Math.max(
      24,
      printableHeight - footerHeight - LABEL_FOOTER_GAP_PT
    );

    const scale = Math.min(
      printableWidth / safeCropWidth,
      availableLabelHeight / safeCropHeight
    );
    const labelWidth = safeCropWidth * scale;
    const labelHeight = safeCropHeight * scale;
    const labelX = originX + (cellWidth - labelWidth) / 2;
    const labelY = printableTop - labelHeight;

    return {
      labelRect: { x: labelX, y: labelY, width: labelWidth, height: labelHeight },
      footerRect: {
        x: originX + OUTER_MARGIN_PT,
        y: labelY - LABEL_FOOTER_GAP_PT - footerHeight,
        width: footerWidth,
        height: footerHeight,
      },
      skuStampPos,
      skuStampMaxWidth,
      qtyBadgeRect,
    };
  }

  const scale = Math.min(
    printableWidth / safeCropWidth,
    printableHeight / safeCropHeight
  );
  const labelWidth = safeCropWidth * scale;
  const labelHeight = safeCropHeight * scale;
  const labelX = originX + (cellWidth - labelWidth) / 2;
  const labelY = printableTop - labelHeight;

  return {
    labelRect: { x: labelX, y: labelY, width: labelWidth, height: labelHeight },
    footerRect: null,
    skuStampPos,
    skuStampMaxWidth,
    qtyBadgeRect,
  };
}

/**
 * Computes non-overlapping placement rectangles in PDF bottom-left coordinates
 * on a 4×6 inch (288 × 432 pt) thermal label page.
 */
export function computeLabelPlacement(
  cropBox: CropBox,
  hasFooter: boolean,
  footerAspectRatio = DEFAULT_FOOTER_ASPECT_RATIO,
  hasQtyBadge = false,
  paperSize: PaperSize = '4x6'
): LabelPlacement {
  if (paperSize === '4x4') {
    return computeCellPlacement(
      cropBox,
      PAPER_DIMENSIONS['4x4'].width,
      PAPER_DIMENSIONS['4x4'].height,
      hasFooter,
      footerAspectRatio,
      hasQtyBadge
    );
  }
  if (paperSize === 'a4-4up') {
    return computeCellPlacement(
      cropBox,
      285.5,
      409,
      hasFooter,
      footerAspectRatio,
      hasQtyBadge
    );
  }
  return computeCellPlacement(
    cropBox,
    PAGE_WIDTH_PT,
    PAGE_HEIGHT_PT,
    hasFooter,
    footerAspectRatio,
    hasQtyBadge
  );
}

function drawQtyBadge(
  outPage: PDFPage,
  rect: PlacementRect,
  totalQty: number,
  font: PDFFont
): void {
  const badgeText = `QTY: ${totalQty}`;
  const fontSize = 8;
  const textWidth = font.widthOfTextAtSize(badgeText, fontSize);
  const badgeWidth = Math.max(rect.width, textWidth + 12);
  const badgeX = rect.x + rect.width - badgeWidth;

  outPage.drawRectangle({
    x: badgeX,
    y: rect.y,
    width: badgeWidth,
    height: rect.height,
    color: rgb(0, 0, 0),
  });

  outPage.drawText(badgeText, {
    x: badgeX + (badgeWidth - textWidth) / 2,
    y: rect.y + 3.8,
    size: fontSize,
    font,
    color: rgb(1, 1, 1),
  });
}

/**
 * Composes a 4×6", 4×4", or A4 4-up vector PDF from parsed label pages, preserving
 * native vector barcodes/QR codes via `embedPage` bounding boxes.
 */
export async function composeThermalPdf(
  sourceFiles: Map<string, ArrayBuffer>,
  orderedLabels: ParsedLabelPage[],
  settings: CropSettings,
  footerRenderer: (label: ParsedLabelPage) => Promise<Uint8Array>
): Promise<Uint8Array> {
  const validation = validateCropSettings(settings);
  if (!validation.valid) {
    throw new Error(validation.shopNameError ?? validation.qrError ?? 'Invalid crop settings.');
  }

  if (orderedLabels.length === 0) {
    throw new Error('No labels available to compose PDF.');
  }

  const outDoc = await PDFDocument.create();
  if (settings.includePicklistPage) {
    await composePicklistPages(outDoc, orderedLabels, settings.paperSize);
  }

  const needBoldFont =
    settings.skuStampEnabled ||
    (settings.qtyBadgeEnabled && orderedLabels.some((l) => l.totalQty > 1));
  const boldFont: PDFFont | null = needBoldFont
    ? await outDoc.embedFont(StandardFonts.HelveticaBold)
    : null;
  const loadedDocs = new Map<string, PDFDocument>();

  const a4PageW = PAPER_DIMENSIONS['a4-4up'].width;
  const a4PageH = PAPER_DIMENSIONS['a4-4up'].height;
  const a4OuterMargin = 12;
  const a4CellW = (a4PageW - a4OuterMargin * 2) / 2; // 285.5
  const a4CellH = (a4PageH - a4OuterMargin * 2) / 2; // 409
  let currentA4Page: PDFPage | null = null;

  for (let i = 0; i < orderedLabels.length; i += 1) {
    const label = orderedLabels[i];
    let srcDoc = loadedDocs.get(label.fileId);
    if (!srcDoc) {
      const buffer = sourceFiles.get(label.fileId);
      if (!buffer) {
        throw new Error(`Source PDF not found for fileId: ${label.fileId}`);
      }
      srcDoc = await PDFDocument.load(buffer);
      loadedDocs.set(label.fileId, srcDoc);
    }

    const pageCount = srcDoc.getPageCount();
    if (label.pageIndex < 0 || label.pageIndex >= pageCount) {
      throw new Error(
        `Page index ${label.pageIndex} out of range for ${label.fileName}`
      );
    }

    const srcPage = srcDoc.getPage(label.pageIndex);
    const { width: srcWidth, height: srcHeight } = srcPage.getSize();
    const bounds = clampBoundingBox(label.cropBox, srcWidth, srcHeight);
    const clampedCropBox: CropBox = {
      x: bounds.left,
      y: bounds.bottom,
      width: bounds.right - bounds.left,
      height: bounds.top - bounds.bottom,
    };

    const embeddedPage = await outDoc.embedPage(srcPage, bounds);

    let embeddedFooter: PDFImage | null = null;
    let footerAspectRatio = DEFAULT_FOOTER_ASPECT_RATIO;
    if (settings.footerEnabled) {
      const pngBytes = await footerRenderer(label);
      embeddedFooter = await outDoc.embedPng(pngBytes);
      footerAspectRatio = embeddedFooter.width / embeddedFooter.height;
    }

    const showQtyBadge = settings.qtyBadgeEnabled && label.totalQty > 1;
    let outPage: PDFPage;
    let placement: LabelPlacement;

    if (settings.paperSize === 'a4-4up') {
      const slot = i % 4;
      if (slot === 0 || !currentA4Page) {
        currentA4Page = outDoc.addPage([a4PageW, a4PageH]);
        // Dashed cut lines dividing 2x2 quadrants
        currentA4Page.drawLine({
          start: { x: a4PageW / 2, y: a4OuterMargin },
          end: { x: a4PageW / 2, y: a4PageH - a4OuterMargin },
          thickness: 0.6,
          dashArray: [4, 4],
          color: rgb(0.7, 0.7, 0.7),
        });
        currentA4Page.drawLine({
          start: { x: a4OuterMargin, y: a4PageH / 2 },
          end: { x: a4PageW - a4OuterMargin, y: a4PageH / 2 },
          thickness: 0.6,
          dashArray: [4, 4],
          color: rgb(0.7, 0.7, 0.7),
        });
      }
      outPage = currentA4Page;
      const col = slot % 2;
      const isTopRow = slot < 2;
      const originX = a4OuterMargin + col * a4CellW;
      const originY = isTopRow ? a4OuterMargin + a4CellH : a4OuterMargin;
      placement = computeCellPlacement(
        clampedCropBox,
        a4CellW,
        a4CellH,
        settings.footerEnabled,
        footerAspectRatio,
        showQtyBadge,
        originX,
        originY
      );
    } else {
      const dims = PAPER_DIMENSIONS[settings.paperSize] ?? PAPER_DIMENSIONS['4x6'];
      outPage = outDoc.addPage([dims.width, dims.height]);
      placement = computeCellPlacement(
        clampedCropBox,
        dims.width,
        dims.height,
        settings.footerEnabled,
        footerAspectRatio,
        showQtyBadge
      );
    }

    outPage.drawPage(embeddedPage, {
      x: placement.labelRect.x,
      y: placement.labelRect.y,
      width: placement.labelRect.width,
      height: placement.labelRect.height,
    });

    if (embeddedFooter && placement.footerRect) {
      outPage.drawImage(embeddedFooter, {
        x: placement.footerRect.x,
        y: placement.footerRect.y,
        width: placement.footerRect.width,
        height: placement.footerRect.height,
      });
    }

    if (settings.skuStampEnabled && boldFont) {
      const fitted = fitSkuStampText(
        formatBottomLeftSkuStamp(label),
        boldFont,
        placement.skuStampMaxWidth
      );
      if (fitted.text) {
        outPage.drawText(fitted.text, {
          x: placement.skuStampPos.x,
          y: placement.skuStampPos.y,
          size: fitted.fontSize,
          font: boldFont,
          color: rgb(0, 0, 0),
        });
      }
    }

    if (showQtyBadge && placement.qtyBadgeRect && boldFont) {
      drawQtyBadge(outPage, placement.qtyBadgeRect, label.totalQty, boldFont);
    }
  }

  return await outDoc.save();
}
