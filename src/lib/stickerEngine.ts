import { normalizeStateName } from '@/lib/stateLanguage';
import {
  ALL_STICKER_CATALOG,
  buildStickerSvgDataUrl,
  getStickerCatalogItem,
  MONUMENT_CATALOG,
  TEDDY_CATALOG,
  type StickerCatalogItem,
  type StickerSvgStyle,
} from '@/lib/stickerSvgLibrary';
import type {
  MonumentStickerId,
  StickerMode,
  StickerPresetId,
  StickerRenderStyle,
} from '@/types/label';

export {
  ALL_STICKER_CATALOG,
  buildStickerSvgDataUrl,
  getStickerCatalogItem,
  MONUMENT_CATALOG,
  TEDDY_CATALOG,
};
export type { StickerCatalogItem, StickerSvgStyle };

export function getStickerPresets(): StickerCatalogItem[] {
  return ALL_STICKER_CATALOG;
}

const STATE_TO_MONUMENT: Record<string, MonumentStickerId> = {
  'uttar pradesh': 'taj-mahal',
  up: 'taj-mahal',
  'in-up': 'taj-mahal',
  'west bengal': 'victoria-memorial',
  wb: 'victoria-memorial',
  'in-wb': 'victoria-memorial',
  calcutta: 'victoria-memorial',
  kolkata: 'victoria-memorial',
  odisha: 'konark-sun-temple',
  orissa: 'konark-sun-temple',
  or: 'konark-sun-temple',
  od: 'konark-sun-temple',
  'in-or': 'konark-sun-temple',
  'in-od': 'konark-sun-temple',
  'tamil nadu': 'brihadeshwara',
  tn: 'brihadeshwara',
  'in-tn': 'brihadeshwara',
  madras: 'brihadeshwara',
  puducherry: 'brihadeshwara',
  pondicherry: 'brihadeshwara',
  'in-py': 'brihadeshwara',
  karnataka: 'hampi-chariot',
  ka: 'hampi-chariot',
  'in-ka': 'hampi-chariot',
  bangalore: 'hampi-chariot',
  mysore: 'hampi-chariot',
  rajasthan: 'hawa-mahal',
  rj: 'hawa-mahal',
  'in-rj': 'hawa-mahal',
  maharashtra: 'gateway-india',
  mh: 'gateway-india',
  'in-mh': 'gateway-india',
  bombay: 'gateway-india',
  mumbai: 'gateway-india',
  telangana: 'charminar',
  tg: 'charminar',
  ts: 'charminar',
  'in-tg': 'charminar',
  'in-ts': 'charminar',
  'andhra pradesh': 'charminar',
  ap: 'charminar',
  'in-ap': 'charminar',
  assam: 'kareng-ghar',
  as: 'kareng-ghar',
  'in-as': 'kareng-ghar',
  'arunachal pradesh': 'kareng-ghar',
  'in-ar': 'kareng-ghar',
  meghalaya: 'kareng-ghar',
  'in-ml': 'kareng-ghar',
  manipur: 'kareng-ghar',
  'in-mn': 'kareng-ghar',
  mizoram: 'kareng-ghar',
  'in-mz': 'kareng-ghar',
  nagaland: 'kareng-ghar',
  'in-nl': 'kareng-ghar',
  gujarat: 'rani-ki-vav',
  gj: 'rani-ki-vav',
  'in-gj': 'rani-ki-vav',
  'dadra and nagar haveli and daman and diu': 'rani-ki-vav',
  'dadra and nagar haveli': 'rani-ki-vav',
  'daman and diu': 'rani-ki-vav',
  'in-dn': 'rani-ki-vav',
  'in-dd': 'rani-ki-vav',
  'in-dh': 'rani-ki-vav',
  punjab: 'golden-temple',
  pb: 'golden-temple',
  'in-pb': 'golden-temple',
  chandigarh: 'golden-temple',
  'in-ch': 'golden-temple',
  'himachal pradesh': 'golden-temple',
  hp: 'golden-temple',
  'in-hp': 'golden-temple',
  'jammu and kashmir': 'golden-temple',
  'jammu & kashmir': 'golden-temple',
  'in-jk': 'golden-temple',
  ladakh: 'golden-temple',
  'in-la': 'golden-temple',
  'madhya pradesh': 'sanchi-stupa',
  mp: 'sanchi-stupa',
  'in-mp': 'sanchi-stupa',
  chhattisgarh: 'sanchi-stupa',
  chattisgarh: 'sanchi-stupa',
  cg: 'sanchi-stupa',
  'in-cg': 'sanchi-stupa',
  'in-ct': 'sanchi-stupa',
  bihar: 'nalanda',
  br: 'nalanda',
  'in-br': 'nalanda',
  delhi: 'india-gate',
  'nct of delhi': 'india-gate',
  'new delhi': 'india-gate',
  dl: 'india-gate',
  'in-dl': 'india-gate',
  haryana: 'india-gate',
  hr: 'india-gate',
  'in-hr': 'india-gate',
  uttarakhand: 'india-gate',
  uttaranchal: 'india-gate',
  uk: 'india-gate',
  'in-uk': 'india-gate',
  'in-ut': 'india-gate',
  goa: 'basilica-goa',
  'in-ga': 'basilica-goa',
  kerala: 'bekal-fort',
  kl: 'bekal-fort',
  'in-kl': 'bekal-fort',
  lakshadweep: 'bekal-fort',
  'in-ld': 'bekal-fort',
  jharkhand: 'baidyanath',
  jh: 'baidyanath',
  'in-jh': 'baidyanath',
  tripura: 'ujjayanta-palace',
  'in-tr': 'ujjayanta-palace',
  sikkim: 'ujjayanta-palace',
  'in-sk': 'ujjayanta-palace',
  'andaman and nicobar islands': 'india-gate',
  'andaman & nicobar islands': 'india-gate',
  'in-an': 'india-gate',
};

/**
 * Resolves a buyer's Indian state/UT to a Ministry of Culture heritage monument sticker ID.
 */
export function resolveMonumentForState(state: string | null | undefined): MonumentStickerId {
  if (!state) return 'taj-mahal';
  const normalized = normalizeStateName(state);
  if (!normalized) return 'taj-mahal';
  if (STATE_TO_MONUMENT[normalized]) {
    return STATE_TO_MONUMENT[normalized];
  }
  for (const [key, monumentId] of Object.entries(STATE_TO_MONUMENT)) {
    if (key.length > 2 && normalized.includes(key)) {
      return monumentId;
    }
  }
  return 'taj-mahal';
}

/**
 * Resolves the effective sticker preset ID for an order label.
 */
export function resolveStickerPresetForLabel(options: {
  mode: StickerMode;
  presetId: StickerPresetId;
  state?: string | null;
  seedIndex?: number;
}): StickerPresetId {
  if (options.mode === 'auto-monument') {
    return resolveMonumentForState(options.state);
  }
  if (options.mode === 'random-teddy') {
    const idx = Math.abs(Math.floor(options.seedIndex ?? 0)) % TEDDY_CATALOG.length;
    return TEDDY_CATALOG[idx].id;
  }
  return options.presetId;
}

/**
 * Computes the image/SVG data URL that must be preloaded before synchronous Canvas drawing.
 */
export function getStickerDataUrlForRender(options: {
  mode: StickerMode;
  presetId: StickerPresetId;
  customDataUrl: string | null;
  state?: string | null;
  seedIndex?: number;
  style?: StickerSvgStyle;
}): string | null {
  if (options.mode === 'custom') {
    return options.customDataUrl;
  }
  const effectiveId = resolveStickerPresetForLabel(options);
  return buildStickerSvgDataUrl(effectiveId, options.style);
}

const ASCII_RAMP = ['@', '#', '%', '*', '+', ':', '.', ' '] as const;
const MAX_STICKER_DATA_URL_LENGTH = 240_000;
const MAX_IMAGE_CACHE_ENTRIES = 60;
const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

/**
 * Loads and caches an HTMLImageElement from a data URL (SVG or raster) for Canvas drawing.
 * Returns null in SSR or if decoding fails (evicting failed entries).
 */
export function loadStickerImage(
  dataUrl: string | null | undefined
): Promise<HTMLImageElement | null> {
  if (!dataUrl || typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  const existing = imageCache.get(dataUrl);
  if (existing) {
    return existing;
  }

  if (imageCache.size >= MAX_IMAGE_CACHE_ENTRIES) {
    const oldestKey = imageCache.keys().next().value;
    if (oldestKey !== undefined) {
      imageCache.delete(oldestKey);
    }
  }

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(dataUrl);
      resolve(null);
    };
    img.src = dataUrl;
  });

  imageCache.set(dataUrl, promise);
  return promise;
}

/**
 * 1-bit Floyd-Steinberg error-diffusion dithering on an RGBA byte buffer.
 * Transparent pixels (alpha < 32) stay pure white with alpha preserved.
 */
export function floydSteinbergDither(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  threshold = 128
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba.length);
  const gray = new Float32Array(width * height);
  const bias = 128 - Math.min(220, Math.max(40, threshold));

  for (let i = 0; i < width * height; i += 1) {
    const idx = i * 4;
    const alpha = rgba[idx + 3] / 255;
    const r = rgba[idx] * alpha + 255 * (1 - alpha);
    const g = rgba[idx + 1] * alpha + 255 * (1 - alpha);
    const b = rgba[idx + 2] * alpha + 255 * (1 - alpha);
    gray[i] = Math.min(255, Math.max(0, 0.299 * r + 0.587 * g + 0.114 * b + bias));
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      const idx = i * 4;
      if (rgba[idx + 3] < 32) {
        out[idx] = 255;
        out[idx + 1] = 255;
        out[idx + 2] = 255;
        out[idx + 3] = 0;
        continue;
      }

      const oldVal = gray[i];
      const newVal = oldVal < 128 ? 0 : 255;
      const err = oldVal - newVal;

      out[idx] = newVal;
      out[idx + 1] = newVal;
      out[idx + 2] = newVal;
      out[idx + 3] = 255;

      if (x + 1 < width) gray[i + 1] += (err * 7) / 16;
      if (y + 1 < height) {
        if (x - 1 >= 0) gray[i + width - 1] += (err * 3) / 16;
        gray[i + width] += (err * 5) / 16;
        if (x + 1 < width) gray[i + width + 1] += (err * 1) / 16;
      }
    }
  }

  return out;
}

/**
 * Converts an RGBA image buffer into monospace ASCII art rows (`cols x rows`).
 */
export function imageDataToAsciiGrid(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  cols = 24,
  rows = 18,
  threshold = 128
): string[] {
  if (width <= 0 || height <= 0 || cols <= 0 || rows <= 0) {
    return [];
  }

  const bias = 128 - Math.min(220, Math.max(40, threshold));
  const lines: string[] = [];

  for (let row = 0; row < rows; row += 1) {
    const y0 = Math.floor((row * height) / rows);
    const y1 = Math.max(y0 + 1, Math.floor(((row + 1) * height) / rows));
    let line = '';

    for (let col = 0; col < cols; col += 1) {
      const x0 = Math.floor((col * width) / cols);
      const x1 = Math.max(x0 + 1, Math.floor(((col + 1) * width) / cols));

      let sumLum = 0;
      let opaqueSamples = 0;
      let totalSamples = 0;

      for (let py = y0; py < y1; py += 1) {
        for (let px = x0; px < x1; px += 1) {
          const idx = (py * width + px) * 4;
          totalSamples += 1;
          const alpha = rgba[idx + 3];
          if (alpha < 32) {
            sumLum += 255;
            continue;
          }
          opaqueSamples += 1;
          const a = alpha / 255;
          const r = rgba[idx] * a + 255 * (1 - a);
          const g = rgba[idx + 1] * a + 255 * (1 - a);
          const b = rgba[idx + 2] * a + 255 * (1 - a);
          sumLum += 0.299 * r + 0.587 * g + 0.114 * b;
        }
      }

      if (opaqueSamples === 0 || totalSamples === 0) {
        line += ' ';
        continue;
      }

      const avg = Math.min(255, Math.max(0, sumLum / totalSamples + bias));
      const rampIdx = Math.min(
        ASCII_RAMP.length - 1,
        Math.max(0, Math.floor((avg / 256) * ASCII_RAMP.length))
      );
      line += ASCII_RAMP[rampIdx];
    }
    lines.push(line);
  }

  return lines;
}

/**
 * Resizes and trims transparent margins of an uploaded PNG/WebP/JPG sticker file
 * into a compact Data URL suitable for thermal Canvas rendering & localStorage.
 */
export async function prepareCustomStickerDataUrl(
  file: File,
  maxDim = 220
): Promise<string> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new Error('Browser canvas environment required to process sticker images');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode sticker image'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (srcW <= 0 || srcH <= 0) {
      throw new Error('Sticker image has invalid dimensions');
    }

    const work = document.createElement('canvas');
    work.width = srcW;
    work.height = srcH;
    const wCtx = work.getContext('2d');
    if (!wCtx) {
      throw new Error('2D canvas context unavailable');
    }
    wCtx.drawImage(img, 0, 0, srcW, srcH);

    const { data } = wCtx.getImageData(0, 0, srcW, srcH);
    let minX = srcW;
    let minY = srcH;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < srcH; y += 1) {
      for (let x = 0; x < srcW; x += 1) {
        if (data[(y * srcW + x) * 4 + 3] >= 24) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    const cropX = maxX >= minX ? minX : 0;
    const cropY = maxY >= minY ? minY : 0;
    const cropW = maxX >= minX ? maxX - minX + 1 : srcW;
    const cropH = maxY >= minY ? maxY - minY + 1 : srcH;

    const dimsToTry = [maxDim, 160, 120, 96].filter(
      (d, idx, arr) => d > 0 && arr.indexOf(d) === idx
    );
    let lastDataUrl = '';

    for (const targetDim of dimsToTry) {
      const scale = Math.min(1, targetDim / Math.max(cropW, cropH));
      const outW = Math.max(1, Math.round(cropW * scale));
      const outH = Math.max(1, Math.round(cropH * scale));

      const out = document.createElement('canvas');
      out.width = outW;
      out.height = outH;
      const oCtx = out.getContext('2d');
      if (!oCtx) {
        throw new Error('2D canvas context unavailable');
      }
      oCtx.drawImage(work, cropX, cropY, cropW, cropH, 0, 0, outW, outH);
      lastDataUrl = out.toDataURL('image/png');
      if (lastDataUrl.length <= MAX_STICKER_DATA_URL_LENGTH) {
        return lastDataUrl;
      }

      const jpgOut = document.createElement('canvas');
      jpgOut.width = outW;
      jpgOut.height = outH;
      const jCtx = jpgOut.getContext('2d');
      if (jCtx) {
        jCtx.fillStyle = '#FFFFFF';
        jCtx.fillRect(0, 0, outW, outH);
        jCtx.drawImage(out, 0, 0);
        const jpegUrl = jpgOut.toDataURL('image/jpeg', 0.85);
        if (jpegUrl.length <= MAX_STICKER_DATA_URL_LENGTH) {
          return jpegUrl;
        }
        lastDataUrl = jpegUrl;
      }
    }

    throw new Error(
      `Sticker image is too large (${Math.round(lastDataUrl.length / 1024)} KB) even after compression. Try a smaller PNG/WebP.`
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export interface DrawStickerOptions {
  mode: StickerMode;
  presetId: StickerPresetId;
  customDataUrl: string | null;
  renderStyle: StickerRenderStyle;
  threshold: number;
  x: number;
  y: number;
  boxSizePx: number;
  darkColor: string;
  lightColor: string;
  accentColor: string;
  fontStack: string;
  customerState?: string | null;
  seedIndex?: number;
  loadedImage?: HTMLImageElement | null;
}

function traceRoundedBox(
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

function drawAsciiConvertedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  options: DrawStickerOptions,
  badgeFooter?: string
): boolean {
  if (typeof document === 'undefined') return false;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (iw <= 0 || ih <= 0) return false;

  const temp = document.createElement('canvas');
  const sw = 28;
  const sh = 24;
  temp.width = sw;
  temp.height = sh;
  const tCtx = temp.getContext('2d');
  if (!tCtx) return false;

  tCtx.drawImage(img, 0, 0, sw, sh);
  const imgData = tCtx.getImageData(0, 0, sw, sh);
  const cols = 24;
  const rows = badgeFooter ? 15 : 18;
  const lines = imageDataToAsciiGrid(imgData.data, sw, sh, cols, rows, options.threshold);

  const { x, y, boxSizePx, darkColor, lightColor, fontStack } = options;
  ctx.save();
  ctx.fillStyle = lightColor;
  ctx.strokeStyle = darkColor;
  ctx.lineWidth = 2.5;
  traceRoundedBox(ctx, x + 2, y + 2, boxSizePx - 4, boxSizePx - 4, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = darkColor;
  const artHeight = badgeFooter ? boxSizePx - 42 : boxSizePx - 18;
  const fontSize = Math.max(7, Math.floor(artHeight / (rows * 0.95)));
  ctx.font = `700 ${fontSize}px "Courier New", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = x + boxSizePx / 2;
  const lineH = artHeight / Math.max(1, lines.length);
  const startY = y + 9 + lineH / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, cx, startY + idx * lineH, boxSizePx - 14);
  });

  if (badgeFooter) {
    ctx.fillStyle = darkColor;
    traceRoundedBox(ctx, x + 14, y + boxSizePx - 34, boxSizePx - 28, 22, 6);
    ctx.fill();
    ctx.fillStyle = lightColor;
    ctx.font = `700 12.5px ${fontStack}`;
    ctx.fillText(badgeFooter, cx, y + boxSizePx - 23, boxSizePx - 36);
  }

  ctx.restore();
  return true;
}

function drawLabeledFallbackSticker(
  ctx: CanvasRenderingContext2D,
  options: DrawStickerOptions,
  title: string,
  badgeText: string
): void {
  const { x, y, boxSizePx, darkColor, lightColor, fontStack } = options;
  const cx = x + boxSizePx / 2;
  const cy = y + boxSizePx / 2;

  ctx.save();
  ctx.fillStyle = lightColor;
  ctx.strokeStyle = darkColor;
  ctx.lineWidth = 3;
  traceRoundedBox(ctx, x + 2, y + 2, boxSizePx - 4, boxSizePx - 4, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = darkColor;
  ctx.font = `700 14px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, cx, cy - 16, boxSizePx - 24);

  traceRoundedBox(ctx, x + 14, y + boxSizePx - 38, boxSizePx - 28, 24, 6);
  ctx.fill();

  ctx.fillStyle = lightColor;
  ctx.font = `700 12.5px ${fontStack}`;
  ctx.fillText(badgeText, cx, y + boxSizePx - 26, boxSizePx - 36);
  ctx.restore();
}

/**
 * Draws either a Ministry of Culture Monument / Teddy Bear WhatsApp sticker
 * (vector SVG or ASCII converted) or a custom uploaded PNG/WebP/JPG image.
 */
export function drawStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  options: DrawStickerOptions
): void {
  if (options.mode === 'custom') {
    if (options.loadedImage && typeof document !== 'undefined') {
      const { loadedImage, renderStyle, threshold, x, y, boxSizePx } = options;
      const iw = loadedImage.naturalWidth || loadedImage.width;
      const ih = loadedImage.naturalHeight || loadedImage.height;
      if (iw > 0 && ih > 0) {
        if (renderStyle === 'ascii') {
          if (drawAsciiConvertedImage(ctx, loadedImage, options)) {
            return;
          }
        } else {
          const targetSample = 96;
          const aspect = iw / ih;
          const sw = aspect >= 1 ? targetSample : Math.max(8, Math.round(targetSample * aspect));
          const sh = aspect >= 1 ? Math.max(8, Math.round(targetSample / aspect)) : targetSample;

          const temp = document.createElement('canvas');
          temp.width = sw;
          temp.height = sh;
          const tCtx = temp.getContext('2d');
          if (tCtx) {
            tCtx.drawImage(loadedImage, 0, 0, sw, sh);
            const imgData = tCtx.getImageData(0, 0, sw, sh);
            const dithered = floydSteinbergDither(imgData.data, sw, sh, threshold);
            imgData.data.set(dithered);
            tCtx.putImageData(imgData, 0, 0);

            ctx.save();
            const scale = Math.min((boxSizePx - 10) / sw, (boxSizePx - 10) / sh);
            const dw = sw * scale;
            const dh = sh * scale;
            const dx = x + (boxSizePx - dw) / 2;
            const dy = y + (boxSizePx - dh) / 2;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(temp, dx, dy, dw, dh);
            ctx.restore();
            return;
          }
        }
      }
    }

    drawLabeledFallbackSticker(ctx, options, 'CUSTOM STICKER', 'UPLOAD IMAGE');
    return;
  }

  const effectiveId = resolveStickerPresetForLabel({
    mode: options.mode,
    presetId: options.presetId,
    state: options.customerState,
    seedIndex: options.seedIndex,
  });
  const catalogItem = getStickerCatalogItem(effectiveId);

  if (options.loadedImage) {
    if (options.renderStyle === 'ascii') {
      if (drawAsciiConvertedImage(ctx, options.loadedImage, options, catalogItem.badgeText)) {
        return;
      }
    } else {
      ctx.save();
      ctx.drawImage(options.loadedImage, options.x, options.y, options.boxSizePx, options.boxSizePx);
      ctx.restore();
      return;
    }
  }

  drawLabeledFallbackSticker(ctx, options, catalogItem.title, catalogItem.badgeText);
}
