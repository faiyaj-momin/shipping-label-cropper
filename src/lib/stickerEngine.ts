import type {
  StickerMode,
  StickerPresetId,
  StickerRenderStyle,
} from '@/types/label';

export interface StickerPresetMeta {
  id: StickerPresetId;
  label: string;
  previewTag: string;
}

export const STICKER_PRESETS: StickerPresetMeta[] = [
  { id: 'happy-box', label: 'Happy Parcel', previewTag: '📦 ^_^' },
  { id: 'namaste', label: 'Namaste', previewTag: '🙏 NAMASTE' },
  { id: 'five-star', label: '5-Star Badge', previewTag: '★ 5/5 ★' },
  { id: 'thumbs-up', label: 'Thumbs Up', previewTag: '👍 SUPER' },
  { id: 'thank-you-heart', label: 'Heart Gift', previewTag: '♥ THANKS' },
  { id: 'kaomoji-sparkle', label: 'ASCII Kaomoji', previewTag: '(ﾉ◕ヮ◕)ﾉ✧' },
];

export function getStickerPresets(): StickerPresetMeta[] {
  return STICKER_PRESETS;
}

const ASCII_RAMP = ['@', '#', '%', '*', '+', ':', '.', ' '] as const;

const MAX_STICKER_DATA_URL_LENGTH = 240_000;
const MAX_IMAGE_CACHE_ENTRIES = 10;
const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

/**
 * Loads and caches an HTMLImageElement from a data URL for synchronous Canvas drawing.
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
    // Composite over white thermal background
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
 * into a compact PNG Data URL suitable for thermal Canvas rendering & localStorage.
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

    // Auto-trim transparent borders (common in WhatsApp WebP stickers)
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

      // Fallback to compact opaque JPEG on white if full RGBA PNG is too large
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

function drawPresetSticker(
  ctx: CanvasRenderingContext2D,
  options: DrawStickerOptions
): void {
  const { presetId, renderStyle, x, y, boxSizePx, darkColor, lightColor, accentColor, fontStack } =
    options;
  const cx = x + boxSizePx / 2;
  const cy = y + boxSizePx / 2;
  const pad = 10;

  // WhatsApp-style bold sticker outline frame
  ctx.save();
  ctx.fillStyle = lightColor;
  ctx.strokeStyle = darkColor;
  ctx.lineWidth = 3;
  traceRoundedBox(ctx, x + 2, y + 2, boxSizePx - 4, boxSizePx - 4, 22);
  ctx.fill();
  ctx.stroke();

  if (presetId === 'kaomoji-sparkle' || renderStyle === 'ascii') {
    const asciiArtMap: Record<StickerPresetId, string[]> = {
      'happy-box': [
        '  +-------+  ',
        ' /|  ^ ^  |\\ ',
        '  | ( v ) |  ',
        '  +-------+  ',
        ' HAPPY ORDER ',
      ],
      namaste: [
        '    /\\_/\\    ',
        '   ( /|\\ )   ',
        '  _// | \\\\_  ',
        '    NAMASTE  ',
        '  THANK YOU! ',
      ],
      'five-star': [
        '  *  ***  *  ',
        '  *********  ',
        '   * 5/5 *   ',
        '  *  ***  *  ',
        '  TOP RATED  ',
      ],
      'thumbs-up': [
        '     __      ',
        '    (  )_    ',
        '   _|  |_)   ',
        '  |____|_)   ',
        '  AWESOME!!  ',
      ],
      'thank-you-heart': [
        '  .*** ***.  ',
        ' ***** ***** ',
        '  *********  ',
        '   *******   ',
        '  THANK YOU  ',
      ],
      'kaomoji-sparkle': [
        '  * . * . *  ',
        '(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧',
        '  [ PARCEL ] ',
        '  THANK YOU! ',
        '  * . * . *  ',
      ],
    };

    const rows = asciiArtMap[presetId];
    ctx.fillStyle = darkColor;
    ctx.font = `700 ${Math.round(boxSizePx * 0.1)}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lineH = (boxSizePx - pad * 2) / (rows.length + 0.5);
    const startY = cy - ((rows.length - 1) * lineH) / 2;
    rows.forEach((row, idx) => {
      ctx.fillText(row, cx, startY + idx * lineH, boxSizePx - 16);
    });
    ctx.restore();
    return;
  }

  // Vector monochrome/duotone WhatsApp-style sticker illustrations
  const iconCy = cy - 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (presetId === 'happy-box') {
    const bw = boxSizePx * 0.48;
    const bh = boxSizePx * 0.38;
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 3.2;
    traceRoundedBox(ctx, cx - bw / 2, iconCy - bh / 2, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    // Box tape & cute face
    ctx.beginPath();
    ctx.moveTo(cx - bw / 2, iconCy - bh * 0.18);
    ctx.lineTo(cx + bw / 2, iconCy - bh * 0.18);
    ctx.stroke();

    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.arc(cx - 13, iconCy + 4, 3.2, 0, Math.PI * 2);
    ctx.arc(cx + 13, iconCy + 4, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, iconCy + 10, 9, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (presetId === 'namaste') {
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 3.2;
    // Left & right folded palms
    ctx.beginPath();
    ctx.moveTo(cx, iconCy - 30);
    ctx.quadraticCurveTo(cx - 22, iconCy - 2, cx - 14, iconCy + 24);
    ctx.lineTo(cx, iconCy + 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, iconCy - 30);
    ctx.quadraticCurveTo(cx + 22, iconCy - 2, cx + 14, iconCy + 24);
    ctx.lineTo(cx, iconCy + 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (presetId === 'five-star') {
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const ang = (Math.PI / 5) * i - Math.PI / 2;
      const r = i % 2 === 0 ? 34 : 15;
      const px = cx + Math.cos(ang) * r;
      const py = iconCy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (presetId === 'thumbs-up') {
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 3.2;
    traceRoundedBox(ctx, cx - 28, iconCy - 4, 15, 28, 3);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 13, iconCy - 4);
    ctx.lineTo(cx - 5, iconCy - 28);
    ctx.quadraticCurveTo(cx + 5, iconCy - 30, cx + 4, iconCy - 12);
    ctx.lineTo(cx + 24, iconCy - 12);
    ctx.quadraticCurveTo(cx + 30, iconCy - 12, cx + 28, iconCy + 16);
    ctx.quadraticCurveTo(cx + 26, iconCy + 24, cx + 16, iconCy + 24);
    ctx.lineTo(cx - 13, iconCy + 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (presetId === 'thank-you-heart') {
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx, iconCy + 26);
    ctx.bezierCurveTo(cx - 42, iconCy - 2, cx - 26, iconCy - 36, cx, iconCy - 14);
    ctx.bezierCurveTo(cx + 26, iconCy - 36, cx + 42, iconCy - 2, cx, iconCy + 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Bold WhatsApp sticker caption pill at bottom
  const captionMap: Record<StickerPresetId, string> = {
    'happy-box': 'HAPPY ORDER!',
    namaste: 'NAMASTE!',
    'five-star': 'RATE 5★!',
    'thumbs-up': 'SUPER BUY!',
    'thank-you-heart': 'THANK YOU!',
    'kaomoji-sparkle': 'THANK YOU!',
  };
  ctx.fillStyle = darkColor;
  traceRoundedBox(ctx, x + 16, y + boxSizePx - 36, boxSizePx - 32, 22, 6);
  ctx.fill();

  ctx.fillStyle = lightColor;
  ctx.font = `700 13px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(captionMap[presetId], cx, y + boxSizePx - 25, boxSizePx - 40);
  ctx.restore();
}

/**
 * Draws either a built-in WhatsApp-style monochrome sticker or a custom uploaded
 * PNG/WebP/JPG converted via Floyd-Steinberg dithering or ASCII mosaic onto Canvas.
 */
export function drawStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  options: DrawStickerOptions
): void {
  if (options.mode === 'custom') {
    if (options.loadedImage && typeof document !== 'undefined') {
      const { loadedImage, renderStyle, threshold, x, y, boxSizePx, darkColor, lightColor } =
        options;
      const iw = loadedImage.naturalWidth || loadedImage.width;
      const ih = loadedImage.naturalHeight || loadedImage.height;
      if (iw > 0 && ih > 0) {
        const targetSample = renderStyle === 'ascii' ? 28 : 96;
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

          if (renderStyle === 'ascii') {
            const cols = Math.min(26, Math.max(12, Math.round(sw * 0.9)));
            const rows = Math.min(20, Math.max(10, Math.round(sh * 0.68)));
            const lines = imageDataToAsciiGrid(imgData.data, sw, sh, cols, rows, threshold);
            ctx.save();
            ctx.fillStyle = lightColor;
            ctx.strokeStyle = darkColor;
            ctx.lineWidth = 2;
            traceRoundedBox(ctx, x + 2, y + 2, boxSizePx - 4, boxSizePx - 4, 14);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = darkColor;
            const fontSize = Math.max(7, Math.floor((boxSizePx - 16) / (rows * 0.95)));
            ctx.font = `700 ${fontSize}px "Courier New", monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const cx = x + boxSizePx / 2;
            const lineH = (boxSizePx - 18) / Math.max(1, lines.length);
            const startY = y + 9 + lineH / 2;
            lines.forEach((line, idx) => {
              ctx.fillText(line, cx, startY + idx * lineH, boxSizePx - 14);
            });
            ctx.restore();
            return;
          }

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

    // Empty/placeholder frame when custom mode is active without an uploaded image
    ctx.save();
    ctx.fillStyle = options.lightColor;
    ctx.strokeStyle = options.darkColor;
    ctx.lineWidth = 2;
    traceRoundedBox(ctx, options.x + 2, options.y + 2, options.boxSizePx - 4, options.boxSizePx - 4, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = options.darkColor;
    ctx.font = `700 13px ${options.fontStack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      'UPLOAD IMAGE',
      options.x + options.boxSizePx / 2,
      options.y + options.boxSizePx / 2,
      options.boxSizePx - 16
    );
    ctx.restore();
    return;
  }

  drawPresetSticker(ctx, options);
}
