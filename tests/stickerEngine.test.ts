// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  drawStickerOnCanvas,
  floydSteinbergDither,
  getStickerPresets,
  imageDataToAsciiGrid,
} from '@/lib/stickerEngine';

describe('stickerEngine', () => {
  it('exposes 6 curated monochrome WhatsApp-style presets', () => {
    const presets = getStickerPresets();
    expect(presets).toHaveLength(6);
    expect(presets.map((p) => p.id)).toContain('kaomoji-sparkle');
  });

  it('converts RGBA pixels with Floyd-Steinberg 1-bit dithering while preserving transparency', () => {
    // 2x2: [dark opaque, mid-gray opaque, bright opaque, transparent]
    const rgba = new Uint8ClampedArray([
      20, 20, 20, 255,
      128, 128, 128, 255,
      240, 240, 240, 255,
      0, 0, 0, 0,
    ]);
    const out = floydSteinbergDither(rgba, 2, 2, 128);
    expect(out.length).toBe(rgba.length);
    // Opaque pixels quantize strictly to 0 or 255
    expect([0, 255]).toContain(out[0]);
    expect([0, 255]).toContain(out[4]);
    expect([0, 255]).toContain(out[8]);
    // Transparent pixel remains alpha = 0
    expect(out[15]).toBe(0);
  });

  it('converts dark and transparent RGBA regions into ASCII art rows', () => {
    // 4x2: left half black opaque, right half transparent
    const rgba = new Uint8ClampedArray([
      0, 0, 0, 255,  0, 0, 0, 255,  0, 0, 0, 0,  0, 0, 0, 0,
      0, 0, 0, 255,  0, 0, 0, 255,  0, 0, 0, 0,  0, 0, 0, 0,
    ]);
    const rows = imageDataToAsciiGrid(rgba, 4, 2, 4, 2, 128);
    expect(rows).toEqual(['@@  ', '@@  ']);
  });

  it('draws preset stickers onto Canvas in both vector and ASCII modes', () => {
    const fillText = vi.fn();
    const fillRect = vi.fn();
    const ctx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      quadraticCurveTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillRect,
      fillText,
    } as unknown as CanvasRenderingContext2D;

    drawStickerOnCanvas(ctx, {
      mode: 'preset',
      presetId: 'happy-box',
      customDataUrl: null,
      renderStyle: 'dither',
      threshold: 128,
      x: 20,
      y: 60,
      boxSizePx: 190,
      darkColor: '#000000',
      lightColor: '#FFFFFF',
      accentColor: '#F3E5CE',
      fontStack: '"Noto Sans", sans-serif',
    });

    expect(fillText).toHaveBeenCalledWith(
      'HAPPY ORDER!',
      expect.any(Number),
      expect.any(Number),
      expect.any(Number)
    );

    fillText.mockClear();
    drawStickerOnCanvas(ctx, {
      mode: 'preset',
      presetId: 'kaomoji-sparkle',
      customDataUrl: null,
      renderStyle: 'ascii',
      threshold: 128,
      x: 20,
      y: 60,
      boxSizePx: 190,
      darkColor: '#000000',
      lightColor: '#FFFFFF',
      accentColor: '#F3E5CE',
      fontStack: '"Noto Sans", sans-serif',
    });

    expect(fillText.mock.calls.some((c) => String(c[0]).includes('◕ヮ◕'))).toBe(true);

    fillText.mockClear();
    drawStickerOnCanvas(ctx, {
      mode: 'custom',
      presetId: 'happy-box',
      customDataUrl: null,
      renderStyle: 'dither',
      threshold: 128,
      x: 20,
      y: 60,
      boxSizePx: 190,
      darkColor: '#000000',
      lightColor: '#FFFFFF',
      accentColor: '#F3E5CE',
      fontStack: '"Noto Sans", sans-serif',
      loadedImage: null,
    });
    expect(fillText.mock.calls.some((c) => c[0] === 'UPLOAD IMAGE')).toBe(true);
    expect(fillText.mock.calls.some((c) => c[0] === 'HAPPY ORDER!')).toBe(false);
  });
});
