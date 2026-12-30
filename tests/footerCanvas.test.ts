// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureLanguageFontsLoaded } from '@/lib/fontLoader';
import {
  drawFooterOnCanvas,
  FOOTER_HEIGHT_PX,
  FOOTER_WIDTH_PX,
  renderFooterCanvasPng,
  wrapCanvasText,
} from '@/lib/footerCanvas';
import { formatRatingMessage } from '@/lib/stateLanguage';

const PNG_MAGIC = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

interface RecordedCanvasOps {
  fillStyles: string[];
  strokeStyles: string[];
  fonts: string[];
  texts: Array<{ text: string; x: number; y: number; font: string; fillStyle: string }>;
  clips: number;
  saves: number;
  restores: number;
  fillRects: Array<{ x: number; y: number; w: number; h: number; fillStyle: string }>;
}

function createMockContext(charWidth = 10): {
  ctx: CanvasRenderingContext2D;
  ops: RecordedCanvasOps;
} {
  const ops: RecordedCanvasOps = {
    fillStyles: [],
    strokeStyles: [],
    fonts: [],
    texts: [],
    clips: 0,
    saves: 0,
    restores: 0,
    fillRects: [],
  };

  let currentFillStyle = '#000000';
  let currentStrokeStyle = '#000000';
  let currentFont = '400 16px sans-serif';
  let currentLineWidth = 1;
  let currentTextAlign: CanvasTextAlign = 'left';
  let currentTextBaseline: CanvasTextBaseline = 'alphabetic';
  let currentLineCap: CanvasLineCap = 'butt';
  let currentLineJoin: CanvasLineJoin = 'miter';

  const ctx = {
    get fillStyle() {
      return currentFillStyle;
    },
    set fillStyle(value: string) {
      currentFillStyle = value;
      ops.fillStyles.push(value.toLowerCase());
    },
    get strokeStyle() {
      return currentStrokeStyle;
    },
    set strokeStyle(value: string) {
      currentStrokeStyle = value;
      ops.strokeStyles.push(value.toLowerCase());
    },
    get font() {
      return currentFont;
    },
    set font(value: string) {
      currentFont = value;
      ops.fonts.push(value);
    },
    get lineWidth() {
      return currentLineWidth;
    },
    set lineWidth(value: number) {
      currentLineWidth = value;
    },
    get textAlign() {
      return currentTextAlign;
    },
    set textAlign(value: CanvasTextAlign) {
      currentTextAlign = value;
    },
    get textBaseline() {
      return currentTextBaseline;
    },
    set textBaseline(value: CanvasTextBaseline) {
      currentTextBaseline = value;
    },
    get lineCap() {
      return currentLineCap;
    },
    set lineCap(value: CanvasLineCap) {
      currentLineCap = value;
    },
    get lineJoin() {
      return currentLineJoin;
    },
    set lineJoin(value: CanvasLineJoin) {
      currentLineJoin = value;
    },
    measureText: vi.fn((text: string) => ({
      width: Array.from(text).length * charWidth,
    })),
    fillRect: vi.fn((x: number, y: number, w: number, h: number) => {
      ops.fillRects.push({ x, y, w, h, fillStyle: currentFillStyle.toLowerCase() });
    }),
    fillText: vi.fn((text: string, x: number, y: number) => {
      ops.texts.push({
        text,
        x,
        y,
        font: currentFont,
        fillStyle: currentFillStyle.toLowerCase(),
      });
    }),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(() => {
      ops.saves += 1;
    }),
    restore: vi.fn(() => {
      ops.restores += 1;
    }),
    clip: vi.fn(() => {
      ops.clips += 1;
    }),
    clearRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D;

  return { ctx, ops };
}

describe('fontLoader', () => {
  const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts');

  beforeEach(() => {
    document.head.querySelectorAll('link[data-indic-font]').forEach((el) => el.remove());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    if (originalFonts) {
      Object.defineProperty(document, 'fonts', originalFonts);
    } else {
      delete (document as { fonts?: FontFaceSet }).fonts;
    }
  });

  it('injects deduplicated Google Fonts links only for requested families and awaits document.fonts.load', async () => {
    const loadMock = vi.fn().mockResolvedValue([]);
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { load: loadMock },
    });

    await ensureLanguageFontsLoaded(['bn', 'ta', 'bn', 'as']);

    const links = Array.from(document.head.querySelectorAll('link[data-indic-font]'));
    expect(links).toHaveLength(2);

    const families = links.map((link) => link.getAttribute('data-indic-font'));
    expect(families).toEqual(['Noto Sans Bengali', 'Noto Sans Tamil']);

    const hrefs = links.map((link) => link.getAttribute('href'));
    expect(hrefs).toEqual([
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap',
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600;700&display=swap',
    ]);
    for (const link of links) {
      expect(link.getAttribute('rel')).toBe('stylesheet');
    }

    expect(loadMock).toHaveBeenCalledWith('700 28px "Noto Sans Bengali"');
    expect(loadMock).toHaveBeenCalledWith('400 24px "Noto Sans Bengali"');
    expect(loadMock).toHaveBeenCalledWith('700 28px "Noto Sans Tamil"');
    expect(loadMock).toHaveBeenCalledWith('400 24px "Noto Sans Tamil"');
    expect(loadMock).toHaveBeenCalledTimes(4);

    // Second call must not inject duplicate <link> elements
    await ensureLanguageFontsLoaded(['bn', 'ta']);
    expect(document.head.querySelectorAll('link[data-indic-font]')).toHaveLength(2);
  });

  it('resolves cleanly when document.fonts.load rejects', async () => {
    const loadMock = vi.fn().mockRejectedValue(new Error('Network offline'));
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { load: loadMock },
    });

    await expect(ensureLanguageFontsLoaded(['hi', 'mr'])).resolves.toBeUndefined();
    expect(document.head.querySelectorAll('link[data-indic-font]')).toHaveLength(1);
    expect(
      document.head.querySelector('link[data-indic-font="Noto Sans Devanagari"]')
    ).not.toBeNull();
  });

  it('resolves cleanly when document.fonts.load exceeds timeoutMs', async () => {
    const neverResolves = new Promise<FontFace[]>(() => {});
    const loadMock = vi.fn().mockReturnValue(neverResolves);
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { load: loadMock },
    });

    const start = Date.now();
    await expect(ensureLanguageFontsLoaded(['gu'], 20)).resolves.toBeUndefined();
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(500);
  });

  it('returns cleanly when document is undefined (SSR)', async () => {
    vi.stubGlobal('document', undefined);
    await expect(ensureLanguageFontsLoaded(['bn'])).resolves.toBeUndefined();
  });

  it('handles missing document.fonts gracefully', async () => {
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: undefined,
    });

    await expect(ensureLanguageFontsLoaded(['kn'])).resolves.toBeUndefined();
    expect(
      document.head.querySelector('link[data-indic-font="Noto Sans Kannada"]')
    ).not.toBeNull();
  });
});

describe('wrapCanvasText', () => {
  it('splits long English and Indic CTAs to stay within maxWidth', () => {
    const { ctx } = createMockContext(10);
    const english =
      'Loved your purchase? Please share a quick rating and review for Meesho today.';
    const englishLines = wrapCanvasText(ctx, english, 220);
    expect(englishLines.length).toBeGreaterThan(2);
    for (const line of englishLines) {
      expect(ctx.measureText(line).width).toBeLessThanOrEqual(220);
    }

    const bengali =
      'আমাদের পণ্য ও পরিষেবা কেমন লাগল, অনুগ্রহ করে Flipkart-তে রেটিং ও রিভিউ দিয়ে জানান।';
    const bengaliLines = wrapCanvasText(ctx, bengali, 240);
    expect(bengaliLines.length).toBeGreaterThan(2);
    for (const line of bengaliLines) {
      expect(ctx.measureText(line).width).toBeLessThanOrEqual(240);
    }
  });

  it('returns an empty array for empty or whitespace text and breaks overly long single words', () => {
    const { ctx } = createMockContext(10);
    expect(wrapCanvasText(ctx, '   ', 200)).toEqual([]);

    const longWord = 'SUPERLONGTOKENWITHOUTSPACES';
    const lines = wrapCanvasText(ctx, longWord, 100);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(ctx.measureText(line).width).toBeLessThanOrEqual(100);
    }
    expect(lines.join('')).toBe(longWord);
  });
});

describe('footerCanvas', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exports 300 DPI dimensions matching 1150 x 336', () => {
    expect(FOOTER_WIDTH_PX).toBe(1150);
    expect(FOOTER_HEIGHT_PX).toBe(336);
  });

  it('draws thermal-bw footer using strictly pure black and white palette', () => {
    const canvas = document.createElement('canvas');
    const { ctx, ops } = createMockContext(11);
    vi.spyOn(canvas, 'getContext').mockReturnValue(ctx);

    const expectedMsg = formatRatingMessage('bn', 0, 'meesho');
    drawFooterOnCanvas(canvas, {
      shopName: '  bharat crafts  ',
      rating: 4.3,
      showRating: true,
      style: 'thermal-bw',
      language: 'bn',
      messageIndex: 0,
      platform: 'meesho',
    });

    expect(canvas.width).toBe(1150);
    expect(canvas.height).toBe(336);

    const allColors = new Set([...ops.fillStyles, ...ops.strokeStyles]);
    expect(allColors.size).toBeGreaterThan(0);
    for (const color of allColors) {
      expect(['#000000', '#ffffff']).toContain(color);
    }

    const renderedTexts = ops.texts.map((t) => t.text);
    expect(renderedTexts).toContain('BHARAT CRAFTS');
    expect(renderedTexts).toContain(expectedMsg.thankYouTitle);
    expect(renderedTexts).toContain(expectedMsg.closingLine);
    expect(renderedTexts).toContain('| 4.3 / 5');
    expect(renderedTexts.join(' ')).toContain('Meesho');

    // Font stack includes Indic Noto Sans family and OS fallbacks
    expect(
      ops.fonts.some((font) =>
        font.includes('"Noto Sans Bengali", "Noto Sans", "Nirmala UI", sans-serif')
      )
    ).toBe(true);

    // Partial star fill uses save/clip/restore
    expect(ops.clips).toBeGreaterThanOrEqual(1);
    expect(ops.saves).toBeGreaterThanOrEqual(1);
    expect(ops.restores).toBe(ops.saves);
  });

  it('draws color footer with warm beige pill, accent rays, and gold/gray stars', () => {
    const canvas = document.createElement('canvas');
    const { ctx, ops } = createMockContext(10);
    vi.spyOn(canvas, 'getContext').mockReturnValue(ctx);

    drawFooterOnCanvas(canvas, {
      shopName: 'Jaipur Looms',
      rating: 4.5,
      showRating: true,
      style: 'color',
      language: 'en',
      messageIndex: 1,
      platform: 'flipkart',
    });

    expect(ops.fillStyles).toContain('#f3e5ce');
    expect(ops.fillStyles).toContain('#111827');
    expect(ops.strokeStyles).toContain('#eab308');
    expect(ops.fillStyles).toContain('#f59e0b');
    expect(ops.fillStyles).toContain('#d1d5db');

    const renderedTexts = ops.texts.map((t) => t.text);
    expect(renderedTexts).toContain('JAIPUR LOOMS');
    expect(renderedTexts).toContain('| 4.5 / 5');
    expect(renderedTexts.join(' ')).toContain('Flipkart');
  });

  it('omits stars and rating score when showRating is false and clamps out-of-range ratings', () => {
    const canvas = document.createElement('canvas');
    const { ctx, ops } = createMockContext(10);
    vi.spyOn(canvas, 'getContext').mockReturnValue(ctx);

    drawFooterOnCanvas(canvas, {
      shopName: 'Test Shop',
      rating: 4.2,
      showRating: false,
      style: 'thermal-bw',
      language: 'en',
      messageIndex: 0,
      platform: 'meesho',
    });

    expect(ops.texts.some((t) => t.text.includes('/ 5'))).toBe(false);
    expect(ops.clips).toBe(0);

    const clampCanvas = document.createElement('canvas');
    const { ctx: clampCtx, ops: clampOps } = createMockContext(10);
    vi.spyOn(clampCanvas, 'getContext').mockReturnValue(clampCtx);

    drawFooterOnCanvas(clampCanvas, {
      shopName: '   ',
      rating: 7.2,
      showRating: true,
      style: 'color',
      language: 'en',
      messageIndex: 0,
      platform: 'meesho',
    });

    expect(clampOps.texts.map((t) => t.text)).toContain('| 5.0 / 5');
    expect(clampOps.texts.every((t) => t.text.trim().length > 0)).toBe(true);
  });

  it('renderFooterCanvasPng returns PNG bytes via toBlob with PNG magic header', async () => {
    const { ctx } = createMockContext(10);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (cb) {
      cb(new Blob([PNG_MAGIC], { type: 'image/png' }));
    });

    const result = await renderFooterCanvasPng({
      shopName: 'Demo Store',
      rating: 4.3,
      showRating: true,
      style: 'thermal-bw',
      language: 'bn',
      messageIndex: 2,
      platform: 'meesho',
    });

    expect(result.widthPx).toBe(1150);
    expect(result.heightPx).toBe(336);
    expect(result.pngBytes).toBeInstanceOf(Uint8Array);
    expect(Array.from(result.pngBytes.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });

  it('renderFooterCanvasPng falls back to toDataURL when toBlob is absent', async () => {
    const { ctx } = createMockContext(10);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
    const originalToBlob = HTMLCanvasElement.prototype.toBlob;
    Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
      configurable: true,
      value: undefined,
    });
    const base64Png = Buffer.from(PNG_MAGIC).toString('base64');
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
      `data:image/png;base64,${base64Png}`
    );

    try {
      const result = await renderFooterCanvasPng({
        shopName: 'Demo Store',
        rating: 4.3,
        showRating: true,
        style: 'color',
        language: 'ta',
        messageIndex: 0,
        platform: 'flipkart',
      });

      expect(result.widthPx).toBe(1150);
      expect(result.heightPx).toBe(336);
      expect(Array.from(result.pngBytes.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
    } finally {
      Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
        configurable: true,
        value: originalToBlob,
      });
    }
  });
});
