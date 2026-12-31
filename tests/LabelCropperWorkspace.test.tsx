// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ParsedLabelPage } from '@/types/label';

const mockParsePdfFile = vi.fn();
const mockComposeThermalPdf = vi.fn();
const mockBuildPicklistPdf = vi.fn().mockResolvedValue(new Uint8Array([37, 80, 68, 70]));
const mockEnsureLanguageFontsLoaded = vi.fn().mockResolvedValue(undefined);
const mockDrawFooterOnCanvas = vi.fn();
const mockRenderFooterCanvasPng = vi.fn().mockResolvedValue({
  pngBytes: new Uint8Array([137, 80, 78, 71]),
  widthPx: 1150,
  heightPx: 336,
});
const mockPickRandomMessageIndex = vi.fn().mockReturnValue(2);
const mockPdfjsGetDocument = vi.fn();

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: { workerSrc: '' },
  getDocument: (...args: unknown[]) => mockPdfjsGetDocument(...args),
}));

vi.mock('@/lib/pdfParser', () => ({
  parsePdfFile: (...args: unknown[]) => mockParsePdfFile(...args),
}));

vi.mock('@/lib/pdfComposer', async () => {
  const actual = await vi.importActual<typeof import('@/lib/pdfComposer')>('@/lib/pdfComposer');
  return {
    ...actual,
    composeThermalPdf: (...args: unknown[]) => mockComposeThermalPdf(...args),
  };
});

vi.mock('@/lib/picklistPdf', async () => {
  const actual = await vi.importActual<typeof import('@/lib/picklistPdf')>('@/lib/picklistPdf');
  return {
    ...actual,
    buildPicklistPdf: (...args: unknown[]) => mockBuildPicklistPdf(...args),
  };
});

vi.mock('@/lib/fontLoader', () => ({
  ensureLanguageFontsLoaded: (...args: unknown[]) => mockEnsureLanguageFontsLoaded(...args),
}));

vi.mock('@/lib/footerCanvas', async () => {
  const actual = await vi.importActual<typeof import('@/lib/footerCanvas')>('@/lib/footerCanvas');
  return {
    ...actual,
    drawFooterOnCanvas: (...args: unknown[]) => mockDrawFooterOnCanvas(...args),
    renderFooterCanvasPng: (...args: unknown[]) => mockRenderFooterCanvasPng(...args),
  };
});

vi.mock('@/lib/stateLanguage', async () => {
  const actual = await vi.importActual<typeof import('@/lib/stateLanguage')>('@/lib/stateLanguage');
  return {
    ...actual,
    pickRandomMessageIndex: (...args: unknown[]) => mockPickRandomMessageIndex(...args),
  };
});

import { LabelCropperWorkspace } from '@/components/LabelCropperWorkspace';

function makeMockLabels(fileId: string, fileName: string, cropHeight = 360): ParsedLabelPage[] {
  return [
    {
      id: `${fileId}-p0`,
      fileId,
      fileName,
      pageIndex: 0,
      platform: 'meesho',
      cropBox: { x: 20, y: 200, width: 550, height: cropHeight },
      pageWidth: 595,
      pageHeight: 842,
      skus: [
        { sku: 'KURTA-RED-M', qty: 1 },
        { sku: 'KURTA-BLU-L', qty: 2 },
      ],
      totalQty: 3,
      isMultiSku: true,
      state: 'West Bengal',
      language: 'bn',
      messageIndex: 0,
      courier: 'Valmo',
      paymentType: 'cod',
      orderId: 'ORD-MULTI-1',
    },
    {
      id: `${fileId}-p1`,
      fileId,
      fileName,
      pageIndex: 1,
      platform: 'flipkart',
      cropBox: { x: 20, y: 400, width: 550, height: 320 },
      pageWidth: 595,
      pageHeight: 842,
      skus: [{ sku: 'SHIRT-BLK-XL', qty: 1 }],
      totalQty: 1,
      isMultiSku: false,
      state: 'Maharashtra',
      language: 'mr',
      messageIndex: 1,
      courier: 'E-Kart Logistics',
      paymentType: 'prepaid',
      orderId: 'OD123456',
    },
  ];
}

function createMockPdfFile(name = 'batch.pdf'): File {
  const bytes = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55]); // %PDF-1.7
  const file = new File([bytes], name, { type: 'application/pdf' });
  Object.defineProperty(file, 'arrayBuffer', {
    value: () => Promise.resolve(bytes.buffer.slice(0)),
  });
  return file;
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('LabelCropperWorkspace', () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const originalOpen = window.open;
  let memoryStorage: Storage;

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      writable: true,
      value: memoryStorage,
    });
    vi.clearAllMocks();
    mockEnsureLanguageFontsLoaded.mockResolvedValue(undefined);
    mockPickRandomMessageIndex.mockReturnValue(2);
    mockComposeThermalPdf.mockResolvedValue(new Uint8Array([37, 80, 68, 70]));
    mockPdfjsGetDocument.mockImplementation(() => ({
      promise: Promise.reject(new Error('No PDF preview in default jsdom test')),
    }));
    mockParsePdfFile.mockImplementation(
      async (_buffer: ArrayBuffer, fileName: string, fileId: string, meeshoMode: string) =>
        makeMockLabels(fileId, fileName, meeshoMode === 'label-only' ? 280 : 360)
    );
    URL.createObjectURL = vi.fn(() => 'blob:mock-thermal-pdf');
    URL.revokeObjectURL = vi.fn();
    window.open = vi.fn(() => ({} as Window));
  });

  afterEach(() => {
    cleanup();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    window.open = originalOpen;
  });

  it('defaults footer toggle ON with empty Shop Name, shows role="alert" on empty export or clear, and clears error when typing', async () => {
    render(<LabelCropperWorkspace />);

    const footerToggle = screen.getByRole('switch', { name: /shop name & rating footer/i });
    expect(footerToggle).toBeChecked();

    const shopNameInput = screen.getByRole('textbox', { name: /shop name/i });
    expect(shopNameInput).toHaveValue('');

    // Clicking Download with empty Shop Name displays inline alert and focuses input
    const downloadBtn = screen.getByRole('button', { name: /download 4×6 pdf/i });
    fireEvent.click(downloadBtn);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/enter your shop name/i);
    expect(shopNameInput).toHaveFocus();
    expect(mockComposeThermalPdf).not.toHaveBeenCalled();

    // Typing a valid Shop Name clears the error
    fireEvent.change(shopNameInput, { target: { value: 'Noor Crafts' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // Clearing Shop Name again re-displays the inline error
    fireEvent.change(shopNameInput, { target: { value: '' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/enter your shop name/i);
  });

  it('clears Shop Name validation error immediately when toggling footer OFF', async () => {
    render(<LabelCropperWorkspace />);

    const shopNameInput = screen.getByRole('textbox', { name: /shop name/i });
    fireEvent.blur(shopNameInput);
    expect(screen.getByRole('alert')).toHaveTextContent(/enter your shop name/i);

    const footerToggle = screen.getByRole('switch', { name: /shop name & rating footer/i });
    fireEvent.click(footerToggle);

    expect(footerToggle).not.toBeChecked();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('updates Meesho mode, Sort mode, Footer Style, and Language Mode cleanly and persists to localStorage', () => {
    render(<LabelCropperWorkspace />);

    const labelInvoiceRadio = screen.getByRole('radio', { name: /label \+ tax invoice/i });
    const labelOnlyRadio = screen.getByRole('radio', { name: /shipping label only/i });
    expect(labelInvoiceRadio).toBeChecked();
    fireEvent.click(labelOnlyRadio);
    expect(labelOnlyRadio).toBeChecked();

    const sortSelect = screen.getByLabelText(/sort order/i) as HTMLSelectElement;
    expect(sortSelect.value).toBe('sku-asc');
    fireEvent.change(sortSelect, { target: { value: 'sku-desc' } });
    expect(sortSelect.value).toBe('sku-desc');
    fireEvent.change(sortSelect, { target: { value: 'original' } });
    expect(sortSelect.value).toBe('original');

    const thermalBwRadio = screen.getByRole('radio', { name: /thermal b&w/i });
    const colorRadio = screen.getByRole('radio', { name: /color/i });
    expect(thermalBwRadio).toBeChecked();
    fireEvent.click(colorRadio);
    expect(colorRadio).toBeChecked();

    const smFontRadio = screen.getByRole('radio', { name: /^sm\b/i });
    const mdFontRadio = screen.getByRole('radio', { name: /^md\b/i });
    const lgFontRadio = screen.getByRole('radio', { name: /^lg\b/i });
    expect(mdFontRadio).toBeChecked();
    fireEvent.click(lgFontRadio);
    expect(lgFontRadio).toBeChecked();
    fireEvent.click(smFontRadio);
    expect(smFontRadio).toBeChecked();

    const langSelect = screen.getByLabelText(/language mode/i) as HTMLSelectElement;
    expect(langSelect.value).toBe('auto');
    fireEvent.change(langSelect, { target: { value: 'hi' } });
    expect(langSelect.value).toBe('hi');

    const saved = JSON.parse(window.localStorage.getItem('label-cropper:settings:v1') ?? '{}');
    expect(saved).toMatchObject({
      meeshoMode: 'label-only',
      sortMode: 'original',
      footerStyle: 'color',
      footerFontSize: 'sm',
      languageMode: 'hi',
      shopName: '',
    });
  });

  it('uploads mock PDF batch, renders SKU summary + State->Language preview cards, re-parses on Meesho mode toggle, shuffles, downloads, prints, and clears', async () => {
    const downloadedNames: string[] = [];
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloadedNames.push(this.download);
      });
    render(<LabelCropperWorkspace />);

    const fileInput = screen.getByTestId('pdf-file-input');
    const file = createMockPdfFile('orders.pdf');
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(mockParsePdfFile).toHaveBeenCalledTimes(1);
    });

    // SkuSummaryBar shows Multi-SKU + individual SKU pills
    const summaryRegion = await screen.findByRole('region', { name: /sku summary/i });
    expect(within(summaryRegion).getByText('Multi-SKU')).toBeInTheDocument();
    expect(within(summaryRegion).getByText('SHIRT-BLK-XL')).toBeInTheDocument();

    // LabelPreviewGrid cards show State -> Language badges and SKU stamps
    const gridRegion = screen.getByRole('region', { name: /label previews/i });
    expect(within(gridRegion).getByText(/West Bengal\s*→\s*Bengali/i)).toBeInTheDocument();
    expect(within(gridRegion).getByText(/Maharashtra\s*→\s*Marathi/i)).toBeInTheDocument();
    expect(
      within(gridRegion).getByText(/MULTI-SKU \(Qty: 3\): KURTA-RED-Mx1, KURTA-BLU-Lx2/i)
    ).toBeInTheDocument();
    expect(within(gridRegion).getByText(/SKU: SHIRT-BLK-XL \(Qty: 1\)/i)).toBeInTheDocument();

    // Footer canvas helper reused
    await waitFor(() => {
      expect(mockDrawFooterOnCanvas).toHaveBeenCalled();
    });

    // Re-roll single card message so messageIndex becomes 2, then verify re-parse preserves it
    mockPickRandomMessageIndex.mockClear();
    const rerollButtons = within(gridRegion).getAllByRole('button', { name: /re-roll/i });
    fireEvent.click(rerollButtons[0]);
    expect(mockPickRandomMessageIndex).toHaveBeenCalledTimes(1);

    // Toggling Meesho mode re-parses without re-upload and preserves messageIndex
    mockParsePdfFile.mockClear();
    mockDrawFooterOnCanvas.mockClear();
    fireEvent.click(screen.getByRole('radio', { name: /shipping label only/i }));
    await waitFor(() => {
      expect(mockParsePdfFile).toHaveBeenCalledTimes(1);
    });
    expect(mockParsePdfFile.mock.calls[0][3]).toBe('label-only');
    await waitFor(() => {
      const preservedCall = mockDrawFooterOnCanvas.mock.calls.find(
        (call) => call[1]?.platform === 'meesho' && call[1]?.messageIndex === 2
      );
      expect(preservedCall).toBeDefined();
    });

    // Shuffle All Messages updates both cards
    mockPickRandomMessageIndex.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /shuffle all messages/i }));
    expect(mockPickRandomMessageIndex).toHaveBeenCalledTimes(2);

    // Attempting Download with empty Shop Name blocks composeThermalPdf and alerts
    fireEvent.click(screen.getByRole('button', { name: /download 4×6 pdf/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/enter your shop name/i);
    expect(mockComposeThermalPdf).not.toHaveBeenCalled();

    // Enter Shop Name, then Download and Print succeed cleanly
    fireEvent.change(screen.getByRole('textbox', { name: /shop name/i }), {
      target: { value: 'Kala Studio' },
    });

    fireEvent.click(screen.getByRole('button', { name: /download 4×6 pdf/i }));
    await waitFor(() => {
      expect(mockComposeThermalPdf).toHaveBeenCalledTimes(1);
    });
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(downloadedNames[0]).toMatch(/^croplabel_meesho-flipkart_\d{4}-\d{2}-\d{2}\.pdf$/);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /print/i }));
    await waitFor(() => {
      expect(mockComposeThermalPdf).toHaveBeenCalledTimes(2);
    });
    expect(window.open).toHaveBeenCalledWith('blob:mock-thermal-pdf', '_blank');

    // Clear All resets summary and preview grid
    fireEvent.click(screen.getByRole('button', { name: /clear all/i }));
    expect(screen.queryByRole('region', { name: /sku summary/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /label previews/i })).not.toBeInTheDocument();

    anchorClickSpy.mockRestore();
  });

  it('discards an in-flight PDF upload when Clear All is clicked before parse resolves', async () => {
    render(<LabelCropperWorkspace />);

    // First upload completes normally so Clear All becomes available
    const fileInput = screen.getByTestId('pdf-file-input');
    fireEvent.change(fileInput, { target: { files: [createMockPdfFile('first.pdf')] } });
    await screen.findByRole('region', { name: /sku summary/i });

    // Second upload stays pending while user clicks Clear All
    let resolvePendingUpload!: (pages: ParsedLabelPage[]) => void;
    mockParsePdfFile.mockImplementationOnce(
      () =>
        new Promise<ParsedLabelPage[]>((resolve) => {
          resolvePendingUpload = resolve;
        })
    );

    fireEvent.change(fileInput, { target: { files: [createMockPdfFile('second.pdf')] } });
    await waitFor(() => {
      expect(mockParsePdfFile).toHaveBeenCalledTimes(2);
    });

    fireEvent.click(screen.getByRole('button', { name: /clear all/i }));
    expect(screen.queryByRole('region', { name: /sku summary/i })).not.toBeInTheDocument();

    // Resolving the stale upload must not repopulate labels or source files
    resolvePendingUpload(makeMockLabels('stale-file', 'second.pdf'));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(screen.queryByRole('region', { name: /sku summary/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /label previews/i })).not.toBeInTheDocument();
  });

  it('re-parses an in-flight Meesho upload when meeshoMode toggles before the initial parse finishes', async () => {
    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    let resolveFirstParse!: (pages: ParsedLabelPage[]) => void;
    mockParsePdfFile.mockImplementationOnce(
      () =>
        new Promise<ParsedLabelPage[]>((resolve) => {
          resolveFirstParse = resolve;
        })
    );

    render(<LabelCropperWorkspace />);

    const fileInput = screen.getByTestId('pdf-file-input');
    fireEvent.change(fileInput, { target: { files: [createMockPdfFile('inflight.pdf')] } });
    await waitFor(() => {
      expect(mockParsePdfFile).toHaveBeenCalledTimes(1);
    });
    expect(mockParsePdfFile.mock.calls[0][3]).toBe('label-invoice');

    // Toggle Meesho mode while the upload is still parsing
    fireEvent.click(screen.getByRole('radio', { name: /shipping label only/i }));

    // Resolve the stale 'label-invoice' parse; workspace must re-parse with 'label-only' before committing
    resolveFirstParse(makeMockLabels('file-inflight', 'inflight.pdf', 360));

    await waitFor(() => {
      expect(mockParsePdfFile).toHaveBeenCalledTimes(2);
    });
    expect(mockParsePdfFile.mock.calls[1][3]).toBe('label-only');

    await screen.findByRole('region', { name: /label previews/i });

    // Confirm committed Meesho page uses the 'label-only' crop height (280)
    fireEvent.change(screen.getByRole('textbox', { name: /shop name/i }), {
      target: { value: 'Kala Studio' },
    });
    fireEvent.click(screen.getByRole('button', { name: /download 4×6 pdf/i }));
    await waitFor(() => {
      expect(mockComposeThermalPdf).toHaveBeenCalledTimes(1);
    });
    const orderedLabelsArg = mockComposeThermalPdf.mock.calls[0][1] as ParsedLabelPage[];
    const meeshoPage = orderedLabelsArg.find((page) => page.platform === 'meesho');
    expect(meeshoPage?.cropBox.height).toBe(280);
    anchorClickSpy.mockRestore();
  });

  it('preserves a message re-roll performed while a meeshoMode re-parse is in flight', async () => {
    render(<LabelCropperWorkspace />);

    const fileInput = screen.getByTestId('pdf-file-input');
    fireEvent.change(fileInput, { target: { files: [createMockPdfFile('orders.pdf')] } });
    const gridRegion = await screen.findByRole('region', { name: /label previews/i });

    // Hold the re-parse open
    let resolveReparse!: (pages: ParsedLabelPage[]) => void;
    mockParsePdfFile.mockImplementationOnce(
      (_buffer: ArrayBuffer, fileName: string, fileId: string) =>
        new Promise<ParsedLabelPage[]>((resolve) => {
          resolveReparse = (pages) => resolve(pages);
          void fileName;
          void fileId;
        })
    );

    mockDrawFooterOnCanvas.mockClear();
    fireEvent.click(screen.getByRole('radio', { name: /shipping label only/i }));
    await waitFor(() => {
      expect(mockParsePdfFile).toHaveBeenCalledTimes(2);
    });
    const reparsedFileId = mockParsePdfFile.mock.calls[1][2] as string;
    const reparsedFileName = mockParsePdfFile.mock.calls[1][1] as string;

    // Re-roll card 0 while re-parse is still pending (returns messageIndex 4)
    mockPickRandomMessageIndex.mockReturnValue(4);
    const rerollButtons = within(gridRegion).getAllByRole('button', { name: /re-roll/i });
    fireEvent.click(rerollButtons[0]);

    // Resolve re-parse with stale messageIndex 0; workspace must keep messageIndex 4
    resolveReparse(makeMockLabels(reparsedFileId, reparsedFileName, 280));

    await waitFor(() => {
      const preservedCall = mockDrawFooterOnCanvas.mock.calls.find(
        (call) => call[1]?.platform === 'meesho' && call[1]?.messageIndex === 4
      );
      expect(preservedCall).toBeDefined();
    });
  });

  it('cancels overlapping pdfjs-dist RenderTask and skips premature page.cleanup() on abort', async () => {
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({
        fillStyle: '',
        fillRect: vi.fn(),
      } as unknown as CanvasRenderingContext2D);

    let rejectFirstRender!: (err: Error) => void;
    const firstCancel = vi.fn(() => {
      const cancelErr = new Error('Rendering cancelled');
      cancelErr.name = 'RenderingCancelledException';
      rejectFirstRender(cancelErr);
    });
    let resolveSecondRender!: () => void;
    const firstCleanup = vi.fn();
    const secondCleanup = vi.fn();

    let renderCallCount = 0;
    const makeMockPage = (cleanupFn: ReturnType<typeof vi.fn>) => ({
      getViewport: () => ({
        convertToViewportRectangle: ([x1, y1, x2, y2]: number[]) => [x1, y1, x2, y2],
      }),
      render: () => {
        renderCallCount += 1;
        if (renderCallCount === 1) {
          return {
            cancel: firstCancel,
            promise: new Promise<void>((_resolve, reject) => {
              rejectFirstRender = reject;
            }),
          };
        }
        return {
          cancel: vi.fn(),
          promise: new Promise<void>((resolve) => {
            resolveSecondRender = resolve;
          }),
        };
      },
      cleanup: cleanupFn,
    });

    mockPdfjsGetDocument.mockReturnValue({
      promise: Promise.resolve({
        numPages: 2,
        getPage: vi.fn(async (pageNum: number) => {
          if (pageNum === 1) {
            return makeMockPage(renderCallCount === 0 ? firstCleanup : secondCleanup);
          }
          // Page 2 settles immediately so test isolates page 1 cancellation.
          return {
            getViewport: () => ({
              convertToViewportRectangle: ([x1, y1, x2, y2]: number[]) => [x1, y1, x2, y2],
            }),
            render: () => ({
              cancel: vi.fn(),
              promise: Promise.resolve(),
            }),
            cleanup: vi.fn(),
          };
        }),
        destroy: vi.fn().mockResolvedValue(undefined),
      }),
    });

    render(<LabelCropperWorkspace />);
    fireEvent.change(screen.getByTestId('pdf-file-input'), {
      target: { files: [createMockPdfFile('cancel-test.pdf')] },
    });

    await waitFor(() => {
      expect(renderCallCount).toBeGreaterThanOrEqual(1);
    });

    // Switch meeshoMode so page 1's cropBox height changes while its first RenderTask is active
    fireEvent.click(screen.getByRole('radio', { name: /shipping label only/i }));

    await waitFor(() => {
      expect(firstCancel).toHaveBeenCalledTimes(1);
    });

    // Aborted first render must not have called page.cleanup() prematurely
    expect(firstCleanup).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(renderCallCount).toBeGreaterThanOrEqual(2);
    });

    resolveSecondRender();
    await waitFor(() => {
      expect(secondCleanup).toHaveBeenCalledTimes(1);
    });

    getContextSpy.mockRestore();
  });

  it('supports v2 paper sizes, courier/payment filters, duplicate removal, and Picklist download with Sticker/QR/Promo UI removed', async () => {
    const downloadedNames: string[] = [];
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloadedNames.push(this.download);
      });

    // Seed stale localStorage settings from earlier builds to verify legacy values
    // never show sticker/QR controls or trigger hidden QR validation errors.
    window.localStorage.setItem(
      'label-cropper:settings:v1',
      JSON.stringify({
        shopName: 'Vistara Textile',
        stickerEnabled: true,
        qrEnabled: true,
        qrInput: '',
        promoText: 'OLDCOUPON',
      })
    );

    // Return duplicate orderId across two uploads to test Duplicate Guard
    mockParsePdfFile.mockImplementation(async (_buf, fileName, fileId) => [
      ...makeMockLabels(fileId, fileName),
    ]);

    render(<LabelCropperWorkspace />);

    // 1. Paper size 4x4 shows gentle Label Only hint and switches cleanly
    fireEvent.click(screen.getByRole('radio', { name: /4×4"/i }));
    expect(screen.getByText(/4×4" is tight for invoices/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /use label only/i }));
    expect(screen.getByRole('radio', { name: /shipping label only/i })).toBeChecked();

    fireEvent.click(screen.getByRole('radio', { name: /a4 4-up/i }));
    expect(screen.getByRole('button', { name: /download a4 4-up pdf/i })).toBeInTheDocument();

    // 2. Sticker, QR Code, and Promo/Coupon UI controls are retired
    expect(screen.queryByRole('switch', { name: /enable footer sticker/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /enable whatsapp support qr/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/promo \/ coupon line/i)).not.toBeInTheDocument();

    // 3. Legacy stored blank QR does NOT block export or raise validation errors
    fireEvent.change(screen.getByRole('textbox', { name: /shop name/i }), {
      target: { value: 'Vistara Textile' },
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // 4. Upload two PDFs containing duplicate Order IDs -> banner + Remove Duplicates
    const input = screen.getByTestId('pdf-file-input');
    fireEvent.change(input, { target: { files: [createMockPdfFile('batch1.pdf')] } });
    await waitFor(() => expect(screen.getByText('4×4" Thermal Label Previews'.replace('4×4" Thermal Label', 'A4 4-up Quadrant'))).toBeInTheDocument());

    fireEvent.change(input, { target: { files: [createMockPdfFile('batch2.pdf')] } });
    await waitFor(() => {
      expect(screen.getByText(/duplicate order ids detected/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /remove duplicates/i }));
    expect(screen.queryByText(/duplicate order ids detected/i)).not.toBeInTheDocument();

    // 5. Courier & Payment filters + Picklist download
    const courierGroup = screen.getByRole('group', { name: /filter by courier/i });
    fireEvent.click(within(courierGroup).getByRole('button', { name: /valmo/i }));
    expect(screen.getByText(/1 of 2 labels/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /download picklist pdf/i }));
    await waitFor(() => {
      expect(mockBuildPicklistPdf).toHaveBeenCalledTimes(1);
    });
    expect(downloadedNames[0]).toMatch(/^croplabel_picklist_meesho_\d{4}-\d{2}-\d{2}\.pdf$/);

    anchorClickSpy.mockRestore();
  });
});
