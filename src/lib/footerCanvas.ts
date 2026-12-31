import { drawQrCodeOnCanvas, normalizeQrTarget } from '@/lib/qrGenerator';
import { formatRatingMessage } from '@/lib/stateLanguage';
import {
  drawStickerOnCanvas,
  getStickerDataUrlForRender,
  loadStickerImage,
} from '@/lib/stickerEngine';
import type {
  FooterFontSize,
  FooterStyle,
  LanguageCode,
  Platform,
  StickerMode,
  StickerPresetId,
  StickerRenderStyle,
  StickerSide,
} from '@/types/label';

export const FOOTER_WIDTH_PX = 1150;
export const FOOTER_HEIGHT_PX = 336;

export interface FooterStickerOptions {
  enabled: boolean;
  mode: StickerMode;
  presetId: StickerPresetId;
  customDataUrl: string | null;
  renderStyle: StickerRenderStyle;
  threshold: number;
  side: StickerSide;
  customerState?: string | null;
  seedIndex?: number;
  loadedImage?: HTMLImageElement | null;
}

export interface FooterQrOptions {
  enabled: boolean;
  input: string;
  caption?: string;
}

export interface FooterRenderOptions {
  shopName: string;
  rating: number;
  showRating: boolean;
  style: FooterStyle;
  fontSize?: FooterFontSize;
  language: LanguageCode;
  messageIndex: number;
  platform: Platform;
  sticker?: FooterStickerOptions;
  qr?: FooterQrOptions;
  promoText?: string;
}

interface FooterTypographyPreset {
  shopPreferredPx: number;
  shopMinPx: number;
  bannerPreferredPx: number;
  bannerMinPx: number;
  ctaWithRating: Array<{ fontSize: number; lineHeight: number }>;
  ctaWithoutRating: Array<{ fontSize: number; lineHeight: number }>;
  scorePx: number;
  starOuterR: number;
  starInnerR: number;
  starSpacing: number;
  closingPreferredPx: number;
  closingMinPx: number;
}

const FOOTER_FONT_PRESETS: Record<FooterFontSize, FooterTypographyPreset> = {
  sm: {
    shopPreferredPx: 18,
    shopMinPx: 13,
    bannerPreferredPx: 22,
    bannerMinPx: 16,
    ctaWithRating: [
      { fontSize: 20, lineHeight: 27 },
      { fontSize: 17, lineHeight: 22 },
      { fontSize: 15, lineHeight: 20 },
    ],
    ctaWithoutRating: [
      { fontSize: 22, lineHeight: 30 },
      { fontSize: 19, lineHeight: 25 },
      { fontSize: 17, lineHeight: 22 },
    ],
    scorePx: 21,
    starOuterR: 14,
    starInnerR: 6,
    starSpacing: 34,
    closingPreferredPx: 16,
    closingMinPx: 12,
  },
  md: {
    shopPreferredPx: 21,
    shopMinPx: 15,
    bannerPreferredPx: 26,
    bannerMinPx: 18,
    ctaWithRating: [
      { fontSize: 23, lineHeight: 31 },
      { fontSize: 19, lineHeight: 25 },
      { fontSize: 17, lineHeight: 22 },
    ],
    ctaWithoutRating: [
      { fontSize: 26, lineHeight: 35 },
      { fontSize: 22, lineHeight: 29 },
      { fontSize: 19, lineHeight: 25 },
    ],
    scorePx: 24,
    starOuterR: 16,
    starInnerR: 7,
    starSpacing: 38,
    closingPreferredPx: 18,
    closingMinPx: 13,
  },
  lg: {
    shopPreferredPx: 25,
    shopMinPx: 17,
    bannerPreferredPx: 30,
    bannerMinPx: 20,
    ctaWithRating: [
      { fontSize: 27, lineHeight: 35 },
      { fontSize: 22, lineHeight: 28 },
      { fontSize: 19, lineHeight: 24 },
    ],
    ctaWithoutRating: [
      { fontSize: 30, lineHeight: 39 },
      { fontSize: 25, lineHeight: 32 },
      { fontSize: 21, lineHeight: 27 },
    ],
    scorePx: 27,
    starOuterR: 17,
    starInnerR: 7.5,
    starSpacing: 40,
    closingPreferredPx: 21,
    closingMinPx: 15,
  },
};

interface FooterPalette {
  background: string;
  leaf: string;
  leafVein: string;
  shopName: string;
  rule: string;
  bannerFill: string;
  bannerText: string;
  accentRay: string;
  ctaText: string;
  starFilled: string;
  starUnfilled: string;
  starStroke: string | null;
  ratingText: string;
  closingText: string;
}

const PALETTES: Record<FooterStyle, FooterPalette> = {
  'thermal-bw': {
    background: '#FFFFFF',
    leaf: '#000000',
    leafVein: '#FFFFFF',
    shopName: '#000000',
    rule: '#000000',
    bannerFill: '#000000',
    bannerText: '#FFFFFF',
    accentRay: '#000000',
    ctaText: '#000000',
    starFilled: '#000000',
    starUnfilled: '#FFFFFF',
    starStroke: '#000000',
    ratingText: '#000000',
    closingText: '#000000',
  },
  color: {
    background: '#FFFFFF',
    leaf: '#2D6A4F',
    leafVein: '#FFFFFF',
    shopName: '#111827',
    rule: '#D6C7B2',
    bannerFill: '#F3E5CE',
    bannerText: '#111827',
    accentRay: '#EAB308',
    ctaText: '#1F2937',
    starFilled: '#F59E0B',
    starUnfilled: '#D1D5DB',
    starStroke: null,
    ratingText: '#111827',
    closingText: '#4B5563',
  },
};

const SIDE_MARGIN = 48;
const CENTER_X = FOOTER_WIDTH_PX / 2;
const CTA_MAX_WIDTH = 980;
const MAX_CTA_LINES = 3;

function splitGraphemes(word: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(word), (item) => item.segment);
  }
  return Array.from(word);
}

function splitLongWord(
  ctx: CanvasRenderingContext2D,
  word: string,
  maxWidth: number
): string[] {
  const chunks: string[] = [];
  const graphemes = splitGraphemes(word);
  let current = '';

  for (const grapheme of graphemes) {
    const candidate = `${current}${grapheme}`;
    if (current && ctx.measureText(candidate).width > maxWidth) {
      chunks.push(current);
      current = grapheme;
    } else {
      current = candidate;
    }
  }

  if (current) {
    chunks.push(current);
  }
  return chunks;
}

/**
 * Wraps text into lines whose measured width stays within `maxWidth`.
 * Splits oversized single words by grapheme cluster to preserve Indic conjuncts.
 */
export function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const trimmed = text.trim();
  if (!trimmed) {
    return [];
  }
  if (!Number.isFinite(maxWidth) || maxWidth <= 0) {
    return [trimmed];
  }

  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      currentLine = candidate;
      continue;
    }

    if (currentLine) {
      lines.push(currentLine);
      currentLine = '';
    }

    if (ctx.measureText(word).width <= maxWidth) {
      currentLine = word;
    } else {
      const broken = splitLongWord(ctx, word, maxWidth);
      if (broken.length > 1) {
        lines.push(...broken.slice(0, -1));
        currentLine = broken[broken.length - 1];
      } else if (broken.length === 1) {
        currentLine = broken[0];
      }
    }
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  fontStack: string,
  preferredPx: number,
  minPx: number,
  maxWidth: number
): { font: string; width: number } {
  let size = preferredPx;
  while (size > minPx) {
    const font = `${weight} ${size}px ${fontStack}`;
    ctx.font = font;
    const width = ctx.measureText(text).width;
    if (width <= maxWidth) {
      return { font, width };
    }
    size -= 1;
  }

  const font = `${weight} ${minPx}px ${fontStack}`;
  ctx.font = font;
  return { font, width: ctx.measureText(text).width };
}

function fitCtaLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontStack: string,
  candidates: Array<{ fontSize: number; lineHeight: number }>,
  maxWidth = CTA_MAX_WIDTH
): { font: string; lines: string[]; lineHeight: number } {
  for (let i = 0; i < candidates.length; i += 1) {
    const { fontSize, lineHeight } = candidates[i];
    const font = `600 ${fontSize}px ${fontStack}`;
    ctx.font = font;
    const lines = wrapCanvasText(ctx, text, maxWidth);
    const maxAllowedForStep = i === 0 ? 2 : MAX_CTA_LINES;
    if (lines.length <= maxAllowedForStep) {
      return { font, lines, lineHeight };
    }
  }

  const fallback = candidates[candidates.length - 1];
  const font = `600 ${fallback.fontSize}px ${fontStack}`;
  ctx.font = font;
  const rawLines = wrapCanvasText(ctx, text, maxWidth);
  if (rawLines.length <= MAX_CTA_LINES) {
    return { font, lines: rawLines, lineHeight: fallback.lineHeight };
  }

  const truncated = rawLines.slice(0, MAX_CTA_LINES);
  let lastLine = truncated[MAX_CTA_LINES - 1];
  while (lastLine.length > 0 && ctx.measureText(`${lastLine}…`).width > maxWidth) {
    const graphemes = splitGraphemes(lastLine);
    graphemes.pop();
    lastLine = graphemes.join('').trimEnd();
  }
  truncated[MAX_CTA_LINES - 1] = `${lastLine}…`;
  return { font, lines: truncated, lineHeight: fallback.lineHeight };
}

function drawBotanicalEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  palette: FooterPalette
): void {
  const baseY = topY + 24;

  // Left leaf
  ctx.fillStyle = palette.leaf;
  ctx.beginPath();
  ctx.moveTo(cx - 2, baseY - 2);
  ctx.bezierCurveTo(cx - 20, baseY - 2, cx - 26, topY + 4, cx - 20, topY + 2);
  ctx.bezierCurveTo(cx - 10, topY + 2, cx - 3, baseY - 12, cx - 2, baseY - 2);
  ctx.closePath();
  ctx.fill();

  // Right leaf
  ctx.beginPath();
  ctx.moveTo(cx + 2, baseY - 2);
  ctx.bezierCurveTo(cx + 20, baseY - 2, cx + 26, topY + 4, cx + 20, topY + 2);
  ctx.bezierCurveTo(cx + 10, topY + 2, cx + 3, baseY - 12, cx + 2, baseY - 2);
  ctx.closePath();
  ctx.fill();

  // Inner mid-veins
  ctx.strokeStyle = palette.leafVein;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 4, baseY - 4);
  ctx.quadraticCurveTo(cx - 11, baseY - 10, cx - 16, topY + 7);
  ctx.moveTo(cx + 4, baseY - 4);
  ctx.quadraticCurveTo(cx + 11, baseY - 10, cx + 16, topY + 7);
  ctx.stroke();

  // Center stem
  ctx.strokeStyle = palette.leaf;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - 10);
  ctx.lineTo(cx, baseY + 2);
  ctx.stroke();
}

function drawHorizontalDividerRow(
  ctx: CanvasRenderingContext2D,
  centerY: number,
  text: string,
  font: string,
  textWidth: number,
  gapPx: number,
  textColor: string,
  ruleColor: string,
  ruleWidth: number
): void {
  const rightEdge = FOOTER_WIDTH_PX - SIDE_MARGIN;

  ctx.strokeStyle = ruleColor;
  ctx.lineWidth = ruleWidth;
  ctx.lineCap = 'round';

  if (!text) {
    ctx.beginPath();
    ctx.moveTo(SIDE_MARGIN, centerY);
    ctx.lineTo(rightEdge, centerY);
    ctx.stroke();
    return;
  }

  const leftLineEnd = Math.max(SIDE_MARGIN, CENTER_X - textWidth / 2 - gapPx);
  const rightLineStart = Math.min(rightEdge, CENTER_X + textWidth / 2 + gapPx);

  ctx.beginPath();
  if (leftLineEnd > SIDE_MARGIN) {
    ctx.moveTo(SIDE_MARGIN, centerY);
    ctx.lineTo(leftLineEnd, centerY);
  }
  if (rightEdge > rightLineStart) {
    ctx.moveTo(rightLineStart, centerY);
    ctx.lineTo(rightEdge, centerY);
  }
  ctx.stroke();

  ctx.font = font;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CENTER_X, centerY);
}

function traceRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function traceNotchedRibbonPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  notchDepth: number
): void {
  const midY = y + height / 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  ctx.lineTo(x + width - notchDepth, midY);
  ctx.lineTo(x + width, y + height);
  ctx.lineTo(x, y + height);
  ctx.lineTo(x + notchDepth, midY);
  ctx.closePath();
}

function drawAccentRays(
  ctx: CanvasRenderingContext2D,
  bannerLeft: number,
  bannerRight: number,
  centerY: number,
  color: string
): void {
  const gap = 14;
  const rays: Array<{ dx1: number; dy1: number; dx2: number; dy2: number }> = [
    { dx1: 0, dy1: -10, dx2: 15, dy2: -18 },
    { dx1: 2, dy1: 0, dx2: 20, dy2: 0 },
    { dx1: 0, dy1: 10, dx2: 15, dy2: 18 },
  ];

  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const ray of rays) {
    // Left side rays
    ctx.moveTo(bannerLeft - gap - ray.dx1, centerY + ray.dy1);
    ctx.lineTo(bannerLeft - gap - ray.dx2, centerY + ray.dy2);
    // Right side rays
    ctx.moveTo(bannerRight + gap + ray.dx1, centerY + ray.dy1);
    ctx.lineTo(bannerRight + gap + ray.dx2, centerY + ray.dy2);
  }
  ctx.stroke();
}

function traceStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number
): void {
  const points = 5;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const angle = (Math.PI / points) * i - Math.PI / 2;
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
}

function drawRatingRow(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  rating: number,
  fontStack: string,
  palette: FooterPalette,
  preset: FooterTypographyPreset
): void {
  const clampedRating = Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 0;
  const scoreLabel = `| ${clampedRating.toFixed(1)} / 5`;
  const scoreFont = `700 ${preset.scorePx}px ${fontStack}`;
  ctx.font = scoreFont;
  const scoreWidth = ctx.measureText(scoreLabel).width;

  const starCount = 5;
  const outerR = preset.starOuterR;
  const innerR = preset.starInnerR;
  const starSpacing = preset.starSpacing;
  const starsWidth = (starCount - 1) * starSpacing + outerR * 2;
  const clusterGap = 16;
  const totalWidth = starsWidth + clusterGap + scoreWidth;
  const startX = centerX - totalWidth / 2;

  for (let i = 0; i < starCount; i += 1) {
    const starCx = startX + outerR + i * starSpacing;
    const fillFraction = Math.max(0, Math.min(1, clampedRating - i));

    // Unfilled star base
    traceStarPath(ctx, starCx, centerY, outerR, innerR);
    ctx.fillStyle = palette.starUnfilled;
    ctx.fill();

    // Proportional fill
    if (fillFraction >= 1) {
      traceStarPath(ctx, starCx, centerY, outerR, innerR);
      ctx.fillStyle = palette.starFilled;
      ctx.fill();
    } else if (fillFraction > 0) {
      ctx.save();
      traceStarPath(ctx, starCx, centerY, outerR, innerR);
      ctx.clip();
      ctx.fillStyle = palette.starFilled;
      ctx.fillRect(
        starCx - outerR,
        centerY - outerR,
        outerR * 2 * fillFraction,
        outerR * 2
      );
      ctx.restore();
    }

    // Crisp outline stroke for monochrome thermal clarity
    if (palette.starStroke) {
      traceStarPath(ctx, starCx, centerY, outerR, innerR);
      ctx.strokeStyle = palette.starStroke;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  ctx.font = scoreFont;
  ctx.fillStyle = palette.ratingText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(scoreLabel, startX + starsWidth + clusterGap, centerY + 1);
}

/**
 * Draws the 300 DPI thermal/color shop rating footer directly onto a Canvas element.
 * Reused by both live UI previews and offscreen PNG export for pdf-lib embedding.
 */
export function drawFooterOnCanvas(
  canvas: HTMLCanvasElement,
  options: FooterRenderOptions
): void {
  canvas.width = FOOTER_WIDTH_PX;
  canvas.height = FOOTER_HEIGHT_PX;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }

  const palette = PALETTES[options.style];
  const preset = FOOTER_FONT_PRESETS[options.fontSize ?? 'md'] ?? FOOTER_FONT_PRESETS.md;
  const message = formatRatingMessage(
    options.language,
    options.messageIndex,
    options.platform
  );
  const fontStack = `"${message.fontFamily}", "Noto Sans", "Nirmala UI", sans-serif`;

  // Crisp white background
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, FOOTER_WIDTH_PX, FOOTER_HEIGHT_PX);

  // 1. Twin-leaf botanical emblem centered near top
  drawBotanicalEmblem(ctx, CENTER_X, 14, palette);

  // 2. Uppercase shop name flanked by horizontal divider rules
  const trimmedShopName = options.shopName.trim().toUpperCase();
  const shopFitted = trimmedShopName
    ? fitFontSize(
        ctx,
        trimmedShopName,
        700,
        fontStack,
        preset.shopPreferredPx,
        preset.shopMinPx,
        680
      )
    : { font: `700 ${preset.shopPreferredPx}px ${fontStack}`, width: 0 };
  drawHorizontalDividerRow(
    ctx,
    56,
    trimmedShopName,
    shopFitted.font,
    shopFitted.width,
    22,
    palette.shopName,
    palette.rule,
    2
  );

  // Compute optional side slots for Sticker & QR Code in middle band (y = 76..266)
  const hasSticker = Boolean(options.sticker?.enabled);
  const qrUrl = options.qr?.enabled ? normalizeQrTarget(options.qr.input) : null;
  const hasQr = qrUrl !== null;

  const stickerSide: StickerSide | null = hasSticker
    ? options.sticker?.side ?? 'left'
    : null;
  const qrSide: StickerSide | null = hasQr
    ? hasSticker
      ? stickerSide === 'left'
        ? 'right'
        : 'left'
      : 'right'
    : null;

  const hasLeftSlot = stickerSide === 'left' || qrSide === 'left';
  const hasRightSlot = stickerSide === 'right' || qrSide === 'right';
  const SLOT_SIZE = 186;
  const SLOT_Y = 76;
  const LEFT_SLOT_X = 28;
  const RIGHT_SLOT_X = FOOTER_WIDTH_PX - 28 - SLOT_SIZE;

  const midCenterX =
    hasLeftSlot && !hasRightSlot
      ? 676
      : !hasLeftSlot && hasRightSlot
        ? 474
        : CENTER_X;
  const bannerMaxWidth =
    hasLeftSlot && hasRightSlot
      ? 630
      : hasLeftSlot || hasRightSlot
        ? 770
        : 960;
  const bannerTextMaxWidth = bannerMaxWidth - 110;
  const ctaMaxWidth =
    hasLeftSlot && hasRightSlot
      ? 630
      : hasLeftSlot || hasRightSlot
        ? 780
        : CTA_MAX_WIDTH;

  if (stickerSide && options.sticker) {
    drawStickerOnCanvas(ctx, {
      mode: options.sticker.mode,
      presetId: options.sticker.presetId,
      customDataUrl: options.sticker.customDataUrl,
      renderStyle: options.sticker.renderStyle,
      threshold: options.sticker.threshold,
      x: stickerSide === 'left' ? LEFT_SLOT_X : RIGHT_SLOT_X,
      y: SLOT_Y,
      boxSizePx: SLOT_SIZE,
      darkColor: palette.shopName,
      lightColor: palette.background,
      accentColor: options.style === 'color' ? '#F3E5CE' : '#E5E7EB',
      fontStack,
      customerState: options.sticker.customerState,
      seedIndex: options.sticker.seedIndex,
      loadedImage: options.sticker.loadedImage,
    });
  }

  if (qrSide && qrUrl) {
    drawQrCodeOnCanvas(ctx, {
      targetUrl: qrUrl,
      caption: options.qr?.caption,
      x: qrSide === 'left' ? LEFT_SLOT_X : RIGHT_SLOT_X,
      y: SLOT_Y + 4,
      boxSizePx: SLOT_SIZE - 8,
      fontStack,
      darkColor: palette.shopName,
      lightColor: palette.background,
      borderColor: palette.rule,
    });
  }

  // 3. Thank-you banner ribbon ('thermal-bw') or rounded warm pill ('color') with accent rays
  const bannerHeight = 48;
  const bannerY = 80;
  const bannerCenterY = bannerY + bannerHeight / 2;
  const bannerFitted = fitFontSize(
    ctx,
    message.thankYouTitle,
    700,
    fontStack,
    preset.bannerPreferredPx,
    preset.bannerMinPx,
    bannerTextMaxWidth
  );
  const notchDepth = options.style === 'thermal-bw' ? 14 : 0;
  const bannerPadX = (hasLeftSlot || hasRightSlot ? 26 : 36) + notchDepth;
  const bannerWidth = Math.min(bannerMaxWidth, bannerFitted.width + bannerPadX * 2);
  const bannerX = midCenterX - bannerWidth / 2;

  if (options.style === 'thermal-bw') {
    traceNotchedRibbonPath(ctx, bannerX, bannerY, bannerWidth, bannerHeight, notchDepth);
  } else {
    traceRoundedRectPath(ctx, bannerX, bannerY, bannerWidth, bannerHeight, bannerHeight / 2);
  }
  ctx.fillStyle = palette.bannerFill;
  ctx.fill();

  if (!hasLeftSlot && !hasRightSlot) {
    drawAccentRays(ctx, bannerX, bannerX + bannerWidth, bannerCenterY, palette.accentRay);
  }

  ctx.font = bannerFitted.font;
  ctx.fillStyle = palette.bannerText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(message.thankYouTitle, midCenterX, bannerCenterY + 1);

  // 4. Wrapped localized rating CTA (auto-shrinking when >2 lines so nothing clips)
  const ctaAreaCenterY = options.showRating ? 181 : 211;
  const ctaCandidates = options.showRating
    ? preset.ctaWithRating
    : preset.ctaWithoutRating;
  const ctaFitted = fitCtaLines(ctx, message.cta, fontStack, ctaCandidates, ctaMaxWidth);
  ctx.font = ctaFitted.font;
  ctx.fillStyle = palette.ctaText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const blockHeight = (ctaFitted.lines.length - 1) * ctaFitted.lineHeight;
  const firstLineY = ctaAreaCenterY - blockHeight / 2;
  for (let i = 0; i < ctaFitted.lines.length; i += 1) {
    ctx.fillText(ctaFitted.lines[i], midCenterX, firstLineY + i * ctaFitted.lineHeight);
  }

  // 5. Optional 5-star rating vector paths + numeric score
  if (options.showRating) {
    drawRatingRow(ctx, midCenterX, 254, options.rating, fontStack, palette, preset);
  }

  // 6. Promo coupon line (if provided) or closing line flanked by horizontal divider rules
  const trimmedPromo = options.promoText?.trim() ?? '';
  const bottomLineText = trimmedPromo ? `★ ${trimmedPromo} ★` : message.closingLine;
  const bottomLineWeight = trimmedPromo ? 700 : 600;
  const closingFitted = fitFontSize(
    ctx,
    bottomLineText,
    bottomLineWeight,
    fontStack,
    preset.closingPreferredPx,
    preset.closingMinPx,
    780
  );
  drawHorizontalDividerRow(
    ctx,
    306,
    bottomLineText,
    closingFitted.font,
    closingFitted.width,
    18,
    trimmedPromo ? palette.shopName : palette.closingText,
    palette.rule,
    1.8
  );
}

function decodePngDataUrl(dataUrl: string): Uint8Array {
  const prefix = 'data:image/png;base64,';
  if (!dataUrl.startsWith(prefix)) {
    throw new Error('Failed to encode footer canvas as PNG');
  }
  const base64 = dataUrl.slice(prefix.length);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer());
  }

  return await new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result && typeof reader.result !== 'string') {
        resolve(new Uint8Array(reader.result));
      } else {
        reject(new Error('Failed to read footer PNG blob'));
      }
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error('Failed to read footer PNG blob'));
    };
    reader.readAsArrayBuffer(blob);
  });
}

/**
 * Renders the shop rating footer onto an offscreen 1150 × 336 Canvas and returns PNG bytes.
 */
export async function renderFooterCanvasPng(
  options: FooterRenderOptions
): Promise<{ pngBytes: Uint8Array; widthPx: number; heightPx: number }> {
  let effectiveOptions = options;
  if (options.sticker?.enabled && !options.sticker.loadedImage) {
    const palette = PALETTES[options.style];
    const dataUrl = getStickerDataUrlForRender({
      mode: options.sticker.mode,
      presetId: options.sticker.presetId,
      customDataUrl: options.sticker.customDataUrl,
      state: options.sticker.customerState,
      seedIndex: options.sticker.seedIndex,
      style: {
        darkColor: palette.shopName,
        lightColor: palette.background,
        accentColor: options.style === 'color' ? '#F3E5CE' : '#E5E7EB',
      },
    });
    const loadedImage = await loadStickerImage(dataUrl);
    effectiveOptions = {
      ...options,
      sticker: {
        ...options.sticker,
        loadedImage,
      },
    };
  }

  const canvas = document.createElement('canvas');
  drawFooterOnCanvas(canvas, effectiveOptions);

  if (typeof canvas.toBlob === 'function') {
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), 'image/png');
    });
    if (blob) {
      const pngBytes = await blobToUint8Array(blob);
      return {
        pngBytes,
        widthPx: FOOTER_WIDTH_PX,
        heightPx: FOOTER_HEIGHT_PX,
      };
    }
  }

  const dataUrl = canvas.toDataURL('image/png');
  return {
    pngBytes: decodePngDataUrl(dataUrl),
    widthPx: FOOTER_WIDTH_PX,
    heightPx: FOOTER_HEIGHT_PX,
  };
}
