import QRCode from 'qrcode';

export interface QrMatrixData {
  size: number;
  modules: Uint8Array;
}

export interface DrawQrOptions {
  targetUrl: string;
  caption?: string;
  x: number;
  y: number;
  boxSizePx: number;
  fontStack: string;
  darkColor: string;
  lightColor: string;
  borderColor?: string;
}

/**
 * Normalizes either a 10-digit Indian WhatsApp number (+91 optional) or an http(s) URL
 * into a scannable target URL. Returns null if invalid.
 */
export function normalizeQrTarget(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const compactPhone = trimmed.replace(/[\s\-().+]/g, '');
  const indianPhoneMatch = compactPhone.match(/^(?:91|0)?([6-9]\d{9})$/);
  if (indianPhoneMatch) {
    return `https://wa.me/91${indianPhoneMatch[1]}`;
  }
  if (/^\d{10}$/.test(compactPhone)) {
    return `https://wa.me/91${compactPhone}`;
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return null;
    }
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname || (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Generates an offline QR matrix synchronously using `qrcode`.
 */
export function generateQrMatrix(targetUrl: string): QrMatrixData {
  const qr = QRCode.create(targetUrl, { errorCorrectionLevel: 'M' });
  return {
    size: qr.modules.size,
    modules: new Uint8Array(qr.modules.data),
  };
}

/**
 * Draws a crisp, pixel-aligned QR code (plus optional caption) onto a Canvas context.
 */
export function drawQrCodeOnCanvas(
  ctx: CanvasRenderingContext2D,
  options: DrawQrOptions
): void {
  const {
    targetUrl,
    caption,
    x,
    y,
    boxSizePx,
    fontStack,
    darkColor,
    lightColor,
    borderColor = darkColor,
  } = options;

  const trimmedCaption = caption?.trim() ?? '';
  const captionSpace = trimmedCaption ? 24 : 0;
  const qrSquareSize = Math.max(48, boxSizePx - captionSpace);
  const qrX = x + (boxSizePx - qrSquareSize) / 2;
  const qrY = y;

  // Background + crisp frame
  ctx.fillStyle = lightColor;
  ctx.fillRect(qrX, qrY, qrSquareSize, qrSquareSize);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(qrX + 1, qrY + 1, qrSquareSize - 2, qrSquareSize - 2);

  const matrix = generateQrMatrix(targetUrl);
  const quietMargin = Math.max(6, Math.round(qrSquareSize * 0.06));
  const innerSize = qrSquareSize - quietMargin * 2;
  const cellSize = innerSize / matrix.size;

  ctx.fillStyle = darkColor;
  for (let row = 0; row < matrix.size; row += 1) {
    for (let col = 0; col < matrix.size; col += 1) {
      if (!matrix.modules[row * matrix.size + col]) {
        continue;
      }
      const px = Math.floor(qrX + quietMargin + col * cellSize);
      const py = Math.floor(qrY + quietMargin + row * cellSize);
      const nextPx = Math.ceil(qrX + quietMargin + (col + 1) * cellSize);
      const nextPy = Math.ceil(qrY + quietMargin + (row + 1) * cellSize);
      ctx.fillRect(px, py, Math.max(1, nextPx - px), Math.max(1, nextPy - py));
    }
  }

  if (trimmedCaption) {
    ctx.font = `700 13px ${fontStack}`;
    ctx.fillStyle = darkColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      trimmedCaption,
      x + boxSizePx / 2,
      qrY + qrSquareSize + captionSpace / 2 + 2,
      boxSizePx + 12
    );
  }
}
