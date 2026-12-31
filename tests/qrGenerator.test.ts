import { describe, expect, it, vi } from 'vitest';
import {
  drawQrCodeOnCanvas,
  generateQrMatrix,
  normalizeQrTarget,
} from '@/lib/qrGenerator';

describe('qrGenerator', () => {
  it('normalizes 10-digit WhatsApp numbers and URLs cleanly', () => {
    expect(normalizeQrTarget('9876543210')).toBe('https://wa.me/919876543210');
    expect(normalizeQrTarget('09876543210')).toBe('https://wa.me/919876543210');
    expect(normalizeQrTarget('+91 98765-43210')).toBe('https://wa.me/919876543210');
    expect(normalizeQrTarget('wa.me/919876543210')).toBe('https://wa.me/919876543210');
    expect(normalizeQrTarget('https://vistaratextile.in/shop')).toBe(
      'https://vistaratextile.in/shop'
    );
    expect(normalizeQrTarget('')).toBeNull();
    expect(normalizeQrTarget('ftp://example.com')).toBeNull();
    expect(normalizeQrTarget('not a url')).toBeNull();
  });

  it('generates a deterministic square QR module matrix offline', () => {
    const matrix = generateQrMatrix('https://wa.me/919876543210');
    expect(matrix.size).toBeGreaterThanOrEqual(21);
    expect(matrix.modules.length).toBe(matrix.size * matrix.size);
    expect(matrix.modules.some((v) => v === 1)).toBe(true);
  });

  it('draws QR modules and optional caption onto a 2D canvas context', () => {
    const fillRect = vi.fn();
    const strokeRect = vi.fn();
    const fillText = vi.fn();
    const ctx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      fillRect,
      strokeRect,
      fillText,
    } as unknown as CanvasRenderingContext2D;

    drawQrCodeOnCanvas(ctx, {
      targetUrl: 'https://wa.me/919876543210',
      caption: 'WhatsApp Support',
      x: 20,
      y: 40,
      boxSizePx: 180,
      fontStack: '"Noto Sans", sans-serif',
      darkColor: '#000000',
      lightColor: '#FFFFFF',
    });

    expect(fillRect.mock.calls.length).toBeGreaterThan(20);
    expect(strokeRect).toHaveBeenCalledTimes(1);
    expect(fillText).toHaveBeenCalledWith(
      'WhatsApp Support',
      expect.any(Number),
      expect.any(Number),
      expect.any(Number)
    );
  });
});
