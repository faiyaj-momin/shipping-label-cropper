import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage } from 'pdf-lib';
import { FOOTER_HEIGHT_PX, FOOTER_WIDTH_PX } from '@/lib/footerCanvas';
import { formatBottomLeftSkuStamp, validateCropSettings } from '@/lib/labelSort';
import type { CropBox, CropSettings, ParsedLabelPage } from '@/types/label';

export const PAGE_WIDTH_PT = 288;
export const PAGE_HEIGHT_PT = 432;

const OUTER_MARGIN_PT = 6;
const PRINTABLE_WIDTH_PT = PAGE_WIDTH_PT - OUTER_MARGIN_PT * 2;
const BOTTOM_STAMP_STRIP_PT = 22;
const PRINTABLE_TOP_PT = PAGE_HEIGHT_PT - OUTER_MARGIN_PT;
const PRINTABLE_HEIGHT_PT = PRINTABLE_TOP_PT - BOTTOM_STAMP_STRIP_PT;
const LABEL_FOOTER_GAP_PT = 6;
const SKU_STAMP_X_PT = 14;
const SKU_STAMP_Y_PT = 8;
const SKU_STAMP_FONT_SIZE_PT = 8.5;
const SKU_STAMP_MIN_FONT_SIZE_PT = 6.5;
const SKU_STAMP_FONT_STEP_PT = 0.5;
const SKU_STAMP_MAX_WIDTH_PT = PAGE_WIDTH_PT - SKU_STAMP_X_PT - OUTER_MARGIN_PT;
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
 * on a 4×6 inch (288 × 432 pt) thermal label page.
 */
export function computeLabelPlacement(
  cropBox: CropBox,
  hasFooter: boolean,
  footerAspectRatio = DEFAULT_FOOTER_ASPECT_RATIO
): LabelPlacement {
  const safeCropWidth =
    Number.isFinite(cropBox.width) && cropBox.width > 0
      ? cropBox.width
      : PRINTABLE_WIDTH_PT;
  const safeCropHeight =
    Number.isFinite(cropBox.height) && cropBox.height > 0
      ? cropBox.height
      : PRINTABLE_HEIGHT_PT;
  const skuStampPos = { x: SKU_STAMP_X_PT, y: SKU_STAMP_Y_PT };

  if (hasFooter) {
    const safeAspect =
      Number.isFinite(footerAspectRatio) && footerAspectRatio > 0
        ? footerAspectRatio
        : DEFAULT_FOOTER_ASPECT_RATIO;
    const footerWidth = PRINTABLE_WIDTH_PT;
    const footerHeight = footerWidth / safeAspect;
    const availableLabelHeight =
      PRINTABLE_HEIGHT_PT - footerHeight - LABEL_FOOTER_GAP_PT;

    const scale = Math.min(
      PRINTABLE_WIDTH_PT / safeCropWidth,
      availableLabelHeight / safeCropHeight
    );
    const labelWidth = safeCropWidth * scale;
    const labelHeight = safeCropHeight * scale;
    const labelX = (PAGE_WIDTH_PT - labelWidth) / 2;
    const labelY = PRINTABLE_TOP_PT - labelHeight;

    return {
      labelRect: { x: labelX, y: labelY, width: labelWidth, height: labelHeight },
      footerRect: {
        x: OUTER_MARGIN_PT,
        y: labelY - LABEL_FOOTER_GAP_PT - footerHeight,
        width: footerWidth,
        height: footerHeight,
      },
      skuStampPos,
    };
  }

  const scale = Math.min(
    PRINTABLE_WIDTH_PT / safeCropWidth,
    PRINTABLE_HEIGHT_PT / safeCropHeight
  );
  const labelWidth = safeCropWidth * scale;
  const labelHeight = safeCropHeight * scale;
  const labelX = (PAGE_WIDTH_PT - labelWidth) / 2;
  const labelY = PRINTABLE_TOP_PT - labelHeight;

  return {
    labelRect: { x: labelX, y: labelY, width: labelWidth, height: labelHeight },
    footerRect: null,
    skuStampPos,
  };
}

/**
 * Composes a 4×6 inch vector PDF from parsed label pages, preserving native
 * vector barcodes/QR codes via `embedPage` bounding boxes.
 */
export async function composeThermalPdf(
  sourceFiles: Map<string, ArrayBuffer>,
  orderedLabels: ParsedLabelPage[],
  settings: CropSettings,
  footerRenderer: (label: ParsedLabelPage) => Promise<Uint8Array>
): Promise<Uint8Array> {
  const validation = validateCropSettings(settings);
  if (!validation.valid) {
    throw new Error(validation.shopNameError ?? 'Invalid crop settings.');
  }

  if (orderedLabels.length === 0) {
    throw new Error('No labels available to compose PDF.');
  }

  const outDoc = await PDFDocument.create();
  const skuFont: PDFFont | null = settings.skuStampEnabled
    ? await outDoc.embedFont(StandardFonts.HelveticaBold)
    : null;
  const loadedDocs = new Map<string, PDFDocument>();

  for (const label of orderedLabels) {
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

    const placement = computeLabelPlacement(
      clampedCropBox,
      settings.footerEnabled,
      footerAspectRatio
    );
    const outPage = outDoc.addPage([PAGE_WIDTH_PT, PAGE_HEIGHT_PT]);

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

    if (settings.skuStampEnabled && skuFont) {
      const fitted = fitSkuStampText(formatBottomLeftSkuStamp(label), skuFont);
      if (fitted.text) {
        outPage.drawText(fitted.text, {
          x: placement.skuStampPos.x,
          y: placement.skuStampPos.y,
          size: fitted.fontSize,
          font: skuFont,
          color: rgb(0, 0, 0),
        });
      }
    }
  }

  return await outDoc.save();
}
