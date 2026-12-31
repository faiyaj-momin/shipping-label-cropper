// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  buildStickerSvgDataUrl,
  drawStickerOnCanvas,
  floydSteinbergDither,
  getStickerPresets,
  imageDataToAsciiGrid,
  MONUMENT_CATALOG,
  resolveMonumentForState,
  resolveStickerPresetForLabel,
  TEDDY_CATALOG,
} from '@/lib/stickerEngine';

describe('stickerEngine', () => {
  it('exposes 18 Ministry of Culture monuments and 6 Teddy Bear WhatsApp stickers', () => {
    expect(MONUMENT_CATALOG).toHaveLength(18);
    expect(TEDDY_CATALOG).toHaveLength(6);
    expect(getStickerPresets()).toHaveLength(24);
  });

  it('auto-resolves buyer Indian state names/abbreviations to matching heritage monuments', () => {
    expect(resolveMonumentForState('West Bengal')).toBe('victoria-memorial');
    expect(resolveMonumentForState('Odisha')).toBe('konark-sun-temple');
    expect(resolveMonumentForState('Rajasthan')).toBe('hawa-mahal');
    expect(resolveMonumentForState('TN')).toBe('brihadeshwara');
    expect(resolveMonumentForState(null)).toBe('taj-mahal');
  });

  it('resolves effective sticker ID across auto-monument, random-teddy, and preset modes', () => {
    expect(
      resolveStickerPresetForLabel({
        mode: 'auto-monument',
        presetId: 'taj-mahal',
        state: 'Maharashtra',
        seedIndex: 2,
      })
    ).toBe('gateway-india');

    expect(
      resolveStickerPresetForLabel({
        mode: 'random-teddy',
        presetId: 'taj-mahal',
        state: 'Maharashtra',
        seedIndex: 1,
      })
    ).toBe(TEDDY_CATALOG[1].id);

    expect(
      resolveStickerPresetForLabel({
        mode: 'preset',
        presetId: 'teddy-heart',
        state: 'Maharashtra',
        seedIndex: 1,
      })
    ).toBe('teddy-heart');
  });

  it('generates die-cut SVG data URLs for every monument and teddy sticker', () => {
    const svgUrl = buildStickerSvgDataUrl('taj-mahal');
    expect(svgUrl.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    const decoded = decodeURIComponent(svgUrl.split(',')[1]);
    expect(decoded).toContain('TAJ MAHAL');
    expect(decoded).toContain('<svg');

    const teddyUrl = buildStickerSvgDataUrl('teddy-heart');
    expect(decodeURIComponent(teddyUrl.split(',')[1])).toContain('HUGS');
  });

  it('converts RGBA pixels with Floyd-Steinberg 1-bit dithering while preserving transparency', () => {
    const rgba = new Uint8ClampedArray([
      20, 20, 20, 255,
      128, 128, 128, 255,
      240, 240, 240, 255,
      0, 0, 0, 0,
    ]);
    const out = floydSteinbergDither(rgba, 2, 2, 128);
    expect(out.length).toBe(rgba.length);
    expect([0, 255]).toContain(out[0]);
    expect([0, 255]).toContain(out[4]);
    expect([0, 255]).toContain(out[8]);
    expect(out[15]).toBe(0);
  });

  it('converts dark and transparent RGBA regions into ASCII art rows', () => {
    const rgba = new Uint8ClampedArray([
      0, 0, 0, 255,  0, 0, 0, 255,  0, 0, 0, 0,  0, 0, 0, 0,
      0, 0, 0, 255,  0, 0, 0, 255,  0, 0, 0, 0,  0, 0, 0, 0,
    ]);
    const rows = imageDataToAsciiGrid(rgba, 4, 2, 4, 2, 128);
    expect(rows).toEqual(['@@  ', '@@  ']);
  });

  it('draws SVG stickers onto Canvas when loaded and falls back cleanly otherwise', () => {
    const fillText = vi.fn();
    const drawImage = vi.fn();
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
      drawImage,
      fillRect: vi.fn(),
      fillText,
    } as unknown as CanvasRenderingContext2D;

    // 1. Loaded SVG image in dither/vector mode draws via ctx.drawImage
    const mockImg = { naturalWidth: 200, naturalHeight: 200 } as HTMLImageElement;
    drawStickerOnCanvas(ctx, {
      mode: 'auto-monument',
      presetId: 'taj-mahal',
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
      customerState: 'West Bengal',
      loadedImage: mockImg,
    });
    expect(drawImage).toHaveBeenCalledWith(mockImg, 20, 60, 190, 190);

    // 2. Without loaded image, fallback renders resolved monument badge
    drawStickerOnCanvas(ctx, {
      mode: 'auto-monument',
      presetId: 'taj-mahal',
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
      customerState: 'West Bengal',
      loadedImage: null,
    });
    expect(fillText).toHaveBeenCalledWith(
      'VICTORIA · WB',
      expect.any(Number),
      expect.any(Number),
      expect.any(Number)
    );

    // 3. Random Teddy fallback renders teddy badge
    fillText.mockClear();
    drawStickerOnCanvas(ctx, {
      mode: 'random-teddy',
      presetId: 'taj-mahal',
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
      seedIndex: 0,
      loadedImage: null,
    });
    expect(fillText).toHaveBeenCalledWith(
      'HUGS & THANKS!',
      expect.any(Number),
      expect.any(Number),
      expect.any(Number)
    );

    // 4. Custom mode without upload shows UPLOAD IMAGE
    fillText.mockClear();
    drawStickerOnCanvas(ctx, {
      mode: 'custom',
      presetId: 'taj-mahal',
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
  });
});
