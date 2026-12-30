// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ParsedLabelPage } from '@/types/label';

const mockParsePdfFile = vi.fn();
const mockComposeThermalPdf = vi.fn();
const mockEnsureLanguageFontsLoaded = vi.fn().mockResolvedValue(undefined);
const mockDrawFooterOnCanvas = vi.fn();
const mockRenderFooterCanvasPng = vi.fn().mockResolvedValue({
  pngBytes: new Uint8Array([137, 80, 78, 71]),
  widthPx: 1150,
  heightPx: 336,
});
const mockPickRandomMessageIndex = vi.fn().mockReturnValue(2);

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

    const langSelect = screen.getByLabelText(/language mode/i) as HTMLSelectElement;
    expect(langSelect.value).toBe('auto');
    fireEvent.change(langSelect, { target: { value: 'hi' } });
    expect(langSelect.value).toBe('hi');

    const saved = JSON.parse(window.localStorage.getItem('label-cropper:settings:v1') ?? '{}');
    expect(saved).toMatchObject({
      meeshoMode: 'label-only',
      sortMode: 'original',
      footerStyle: 'color',
      languageMode: 'hi',
      shopName: '',
    });
  });

  it('uploads mock PDF batch, renders SKU summary + State->Language preview cards, re-parses on Meesho mode toggle, shuffles, downloads, prints, and clears', async () => {
    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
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
});
