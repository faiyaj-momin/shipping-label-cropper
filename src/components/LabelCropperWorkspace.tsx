'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Download,
  Loader2,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useCropperSettings } from '@/hooks/useCropperSettings';
import { ensureLanguageFontsLoaded } from '@/lib/fontLoader';
import { renderFooterCanvasPng } from '@/lib/footerCanvas';
import {
  deduplicateByOrderId,
  filterParsedLabels,
  findDuplicateOrderIds,
  sortParsedLabels,
  summarizeSkus,
  validateCropSettings,
} from '@/lib/labelSort';
import { composeThermalPdf } from '@/lib/pdfComposer';
import { parsePdfFile } from '@/lib/pdfParser';
import { buildPicklistPdf } from '@/lib/picklistPdf';
import {
  pickRandomMessageIndex,
  resolveLanguageForState,
} from '@/lib/stateLanguage';
import type {
  LanguageCode,
  MeeshoCropMode,
  ParsedLabelPage,
  PaymentType,
  Platform,
} from '@/types/label';
import { Dropzone } from './Dropzone';
import { LabelPreviewGrid } from './LabelPreviewGrid';
import { SettingsPanel } from './SettingsPanel';
import { SkuSummaryBar } from './SkuSummaryBar';

export interface LabelCropperWorkspaceProps {
  defaultPlatformHint?: 'all' | 'meesho' | 'flipkart';
}

function collectUniqueLanguages(
  labels: ParsedLabelPage[],
  languageMode: LanguageCode | 'auto'
): LanguageCode[] {
  const unique = new Set<LanguageCode>();
  if (languageMode !== 'auto') {
    unique.add(languageMode);
  }
  for (const label of labels) {
    unique.add(resolveLanguageForState(label.state, languageMode));
  }
  return Array.from(unique);
}

export function LabelCropperWorkspace({
  defaultPlatformHint = 'all',
}: LabelCropperWorkspaceProps) {
  const { settings, updateSetting, validation } = useCropperSettings();

  const sourceFilesRef = useRef<Map<string, ArrayBuffer>>(new Map());
  const fileNamesRef = useRef<Map<string, string>>(new Map());
  const shopNameInputRef = useRef<HTMLInputElement | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);
  const uploadCounterRef = useRef(0);
  const activeUploadsRef = useRef(0);
  const reparseSeqRef = useRef(0);
  const sessionEpochRef = useRef(0);
  const prevMeeshoModeRef = useRef<MeeshoCropMode>(settings.meeshoMode);
  const latestMeeshoModeRef = useRef<MeeshoCropMode>(settings.meeshoMode);
  latestMeeshoModeRef.current = settings.meeshoMode;

  const [labels, setLabels] = useState<ParsedLabelPage[]>([]);
  const labelsRef = useRef<ParsedLabelPage[]>([]);
  labelsRef.current = labels;

  const [sourceSnapshot, setSourceSnapshot] = useState<Map<string, ArrayBuffer>>(
    () => new Map()
  );
  const [courierFilter, setCourierFilter] = useState<string | 'all'>('all');
  const [paymentFilter, setPaymentFilter] = useState<PaymentType | 'all'>('all');
  const [isParsing, setIsParsing] = useState(false);
  const [isReparsing, setIsReparsing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [shopNameTouched, setShopNameTouched] = useState(false);
  const [qrTouched, setQrTouched] = useState(false);
  const [exportAttempted, setExportAttempted] = useState(false);
  const [previewMessageIndex, setPreviewMessageIndex] = useState(0);

  const duplicateOrderMap = useMemo(() => findDuplicateOrderIds(labels), [labels]);

  const courierOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const label of labels) {
      const name = label.courier?.trim() || 'Unknown';
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [labels]);

  const paymentCounts = useMemo(() => {
    const counts = { cod: 0, prepaid: 0, unknown: 0 };
    for (const label of labels) {
      counts[label.paymentType] += 1;
    }
    return counts;
  }, [labels]);

  const filteredLabels = useMemo(
    () =>
      filterParsedLabels(labels, {
        courier: courierFilter,
        payment: paymentFilter,
      }),
    [labels, courierFilter, paymentFilter]
  );

  const orderedLabels = useMemo(
    () => sortParsedLabels(filteredLabels, settings.sortMode),
    [filteredLabels, settings.sortMode]
  );

  const skuBuckets = useMemo(
    () => summarizeSkus(orderedLabels),
    [orderedLabels]
  );

  const platformCounts = useMemo(() => {
    const counts = { meesho: 0, flipkart: 0, unknown: 0 };
    for (const label of orderedLabels) {
      counts[label.platform] += 1;
    }
    return counts;
  }, [orderedLabels]);

  const showShopNameError = Boolean(
    settings.footerEnabled &&
      validation.shopNameError &&
      (shopNameTouched || exportAttempted)
  );
  const shopNameError = showShopNameError
    ? (validation.shopNameError ?? null)
    : null;

  const showQrError = Boolean(
    settings.footerEnabled &&
      settings.qrEnabled &&
      validation.qrError &&
      (qrTouched || exportAttempted)
  );
  const qrError = showQrError ? (validation.qrError ?? null) : null;

  const handleUpdateSetting = useCallback(
    <K extends keyof typeof settings>(key: K, value: (typeof settings)[K]) => {
      if (key === 'shopName') {
        setShopNameTouched(true);
        setExportError(null);
      }
      if (key === 'qrInput') {
        setQrTouched(true);
        setExportError(null);
      }
      if (key === 'qrEnabled' && value === false) {
        setQrTouched(false);
        setExportError(null);
      }
      if (key === 'footerEnabled' && value === false) {
        setExportAttempted(false);
        setExportError(null);
      }
      updateSetting(key, value);
    },
    [updateSetting]
  );

  // Re-parse Meesho pages when meeshoMode switches so sellers never have to re-upload.
  useEffect(() => {
    if (prevMeeshoModeRef.current === settings.meeshoMode) {
      return;
    }
    prevMeeshoModeRef.current = settings.meeshoMode;

    if (sourceFilesRef.current.size === 0) {
      return;
    }

    const meeshoFileIds = new Set(
      labelsRef.current
        .filter((label) => label.platform === 'meesho')
        .map((label) => label.fileId)
    );
    if (meeshoFileIds.size === 0) {
      return;
    }

    const seq = (reparseSeqRef.current += 1);
    const startedEpoch = sessionEpochRef.current;
    const modeToUse = settings.meeshoMode;

    let cancelled = false;
    setIsReparsing(true);

    const reparse = async () => {
      try {
        const reparsedByFile = new Map<string, ParsedLabelPage[]>();

        for (const fileId of meeshoFileIds) {
          const buffer = sourceFilesRef.current.get(fileId);
          const fileName = fileNamesRef.current.get(fileId) ?? 'labels.pdf';
          if (!buffer) continue;

          const parsed = await parsePdfFile(
            buffer.slice(0),
            fileName,
            fileId,
            modeToUse
          );
          if (
            cancelled ||
            seq !== reparseSeqRef.current ||
            startedEpoch !== sessionEpochRef.current
          ) {
            return;
          }
          reparsedByFile.set(fileId, parsed);
        }

        if (
          cancelled ||
          seq !== reparseSeqRef.current ||
          startedEpoch !== sessionEpochRef.current
        ) {
          return;
        }

        setLabels((prev) => {
          const latestMessageIndexById = new Map<string, number>();
          for (const existing of prev) {
            latestMessageIndexById.set(existing.id, existing.messageIndex);
          }

          const next: ParsedLabelPage[] = [];
          const replacedFiles = new Set<string>();

          for (const existing of prev) {
            const replacement = reparsedByFile.get(existing.fileId);
            if (!replacement) {
              next.push(existing);
              continue;
            }
            if (!replacedFiles.has(existing.fileId)) {
              replacedFiles.add(existing.fileId);
              for (const page of replacement) {
                const prevMsgIdx = latestMessageIndexById.get(page.id);
                next.push(
                  prevMsgIdx !== undefined
                    ? { ...page, messageIndex: prevMsgIdx }
                    : page
                );
              }
            }
          }
          return next;
        });
      } catch (error) {
        if (!cancelled && seq === reparseSeqRef.current) {
          setParseError(
            error instanceof Error
              ? error.message
              : 'Failed to re-crop Meesho PDF pages.'
          );
        }
      } finally {
        if (
          !cancelled &&
          seq === reparseSeqRef.current &&
          startedEpoch === sessionEpochRef.current
        ) {
          setIsReparsing(false);
        }
      }
    };

    void reparse();

    return () => {
      cancelled = true;
    };
  }, [settings.meeshoMode]);

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;

      const startedEpoch = sessionEpochRef.current;
      activeUploadsRef.current += 1;
      setIsParsing(true);
      setParseError(null);
      setExportError(null);

      try {
        interface StagedFile {
          fileId: string;
          fileName: string;
          buffer: ArrayBuffer;
          pages: ParsedLabelPage[];
          parsedWithMode: MeeshoCropMode;
        }

        const pendingFiles: StagedFile[] = [];
        const failedFiles: string[] = [];

        for (const file of files) {
          if (sessionEpochRef.current !== startedEpoch) return;
          const fileId = `pdf-${(uploadCounterRef.current += 1)}`;
          const modeUsed = latestMeeshoModeRef.current;
          try {
            const buffer = await file.arrayBuffer();
            if (sessionEpochRef.current !== startedEpoch) return;

            let pages = await parsePdfFile(
              buffer.slice(0),
              file.name,
              fileId,
              modeUsed
            );
            if (sessionEpochRef.current !== startedEpoch) return;

            let finalMode = modeUsed;
            if (
              latestMeeshoModeRef.current !== modeUsed &&
              pages.some((p) => p.platform === 'meesho')
            ) {
              const prevMsgById = new Map(pages.map((p) => [p.id, p.messageIndex]));
              finalMode = latestMeeshoModeRef.current;
              const reparsed = await parsePdfFile(
                buffer.slice(0),
                file.name,
                fileId,
                finalMode
              );
              if (sessionEpochRef.current !== startedEpoch) return;
              pages = reparsed.map((p) => {
                const idx = prevMsgById.get(p.id);
                return idx !== undefined ? { ...p, messageIndex: idx } : p;
              });
            }

            pendingFiles.push({
              fileId,
              fileName: file.name,
              buffer,
              pages,
              parsedWithMode: finalMode,
            });
          } catch {
            failedFiles.push(file.name);
          }
        }

        if (sessionEpochRef.current !== startedEpoch) return;

        for (const entry of pendingFiles) {
          if (
            entry.parsedWithMode !== latestMeeshoModeRef.current &&
            entry.pages.some((p) => p.platform === 'meesho')
          ) {
            const prevMsgById = new Map(entry.pages.map((p) => [p.id, p.messageIndex]));
            const targetMode = latestMeeshoModeRef.current;
            try {
              const reparsed = await parsePdfFile(
                entry.buffer.slice(0),
                entry.fileName,
                entry.fileId,
                targetMode
              );
              if (sessionEpochRef.current !== startedEpoch) return;
              entry.pages = reparsed.map((p) => {
                const idx = prevMsgById.get(p.id);
                return idx !== undefined ? { ...p, messageIndex: idx } : p;
              });
              entry.parsedWithMode = targetMode;
            } catch {
              // Keep initial parsed pages if reconcile fails.
            }
          }
        }

        if (sessionEpochRef.current !== startedEpoch) return;

        const newlyParsed: ParsedLabelPage[] = [];
        for (const entry of pendingFiles) {
          sourceFilesRef.current.set(entry.fileId, entry.buffer);
          fileNamesRef.current.set(entry.fileId, entry.fileName);
          newlyParsed.push(...entry.pages);
        }

        if (newlyParsed.length > 0) {
          setLabels((prev) => [...prev, ...newlyParsed]);
          setSourceSnapshot(new Map(sourceFilesRef.current));
          if (settings.footerEnabled) {
            void ensureLanguageFontsLoaded(
              collectUniqueLanguages(newlyParsed, settings.languageMode)
            );
          }
        }

        if (failedFiles.length > 0) {
          setParseError(
            `Could not read ${failedFiles.join(', ')}. Make sure it is a valid, unencrypted PDF.`
          );
        }
      } finally {
        if (sessionEpochRef.current === startedEpoch) {
          activeUploadsRef.current = Math.max(0, activeUploadsRef.current - 1);
          if (activeUploadsRef.current === 0) {
            setIsParsing(false);
          }
        }
      }
    },
    [settings.footerEnabled, settings.languageMode]
  );

  const handleRerollMessage = useCallback(
    (labelId: string) => {
      setLabels((prev) =>
        prev.map((label) => {
          if (label.id !== labelId) return label;
          const lang = resolveLanguageForState(label.state, settings.languageMode);
          return { ...label, messageIndex: pickRandomMessageIndex(lang) };
        })
      );
    },
    [settings.languageMode]
  );

  const handleShuffleAll = useCallback(() => {
    setLabels((prev) =>
      prev.map((label) => {
        const lang = resolveLanguageForState(label.state, settings.languageMode);
        return { ...label, messageIndex: pickRandomMessageIndex(lang) };
      })
    );
  }, [settings.languageMode]);

  const handleRemoveDuplicates = useCallback(() => {
    const { uniqueLabels } = deduplicateByOrderId(labelsRef.current);
    const activeFileIds = new Set(uniqueLabels.map((l) => l.fileId));
    for (const fileId of Array.from(sourceFilesRef.current.keys())) {
      if (!activeFileIds.has(fileId)) {
        sourceFilesRef.current.delete(fileId);
        fileNamesRef.current.delete(fileId);
      }
    }
    setLabels(uniqueLabels);
    setSourceSnapshot(new Map(sourceFilesRef.current));

    if (
      courierFilter !== 'all' &&
      !uniqueLabels.some(
        (l) => (l.courier?.trim() || 'Unknown').toLowerCase() === courierFilter.toLowerCase()
      )
    ) {
      setCourierFilter('all');
    }
    if (
      paymentFilter !== 'all' &&
      !uniqueLabels.some((l) => l.paymentType === paymentFilter)
    ) {
      setPaymentFilter('all');
    }
  }, [courierFilter, paymentFilter]);

  const handleClearAll = useCallback(() => {
    sessionEpochRef.current += 1;
    reparseSeqRef.current += 1;
    activeUploadsRef.current = 0;
    sourceFilesRef.current.clear();
    fileNamesRef.current.clear();
    setLabels([]);
    setSourceSnapshot(new Map());
    setCourierFilter('all');
    setPaymentFilter('all');
    setParseError(null);
    setExportError(null);
    setExportAttempted(false);
    setIsParsing(false);
    setIsReparsing(false);
  }, []);

  const buildComposedPdf = useCallback(async (): Promise<Uint8Array | null> => {
    const check = validateCropSettings(settings);
    if (!check.valid) {
      setExportAttempted(true);
      setExportError(null);
      if (check.shopNameError) {
        shopNameInputRef.current?.focus();
      } else if (check.qrError) {
        qrInputRef.current?.focus();
      }
      return null;
    }

    if (orderedLabels.length === 0) {
      setExportError('No labels match the current upload/filter selection.');
      return null;
    }

    setExportError(null);

    if (settings.footerEnabled) {
      const langs = collectUniqueLanguages(orderedLabels, settings.languageMode);
      await ensureLanguageFontsLoaded(langs);
    }

    const safeFiles = new Map<string, ArrayBuffer>();
    for (const [fileId, buffer] of sourceFilesRef.current.entries()) {
      safeFiles.set(fileId, buffer.slice(0));
    }

    return await composeThermalPdf(
      safeFiles,
      orderedLabels,
      settings,
      async (label) => {
        const language = resolveLanguageForState(
          label.state,
          settings.languageMode
        );
        const { pngBytes } = await renderFooterCanvasPng({
          shopName: settings.shopName,
          rating: settings.rating,
          showRating: settings.showRating,
          style: settings.footerStyle,
          fontSize: settings.footerFontSize,
          language,
          messageIndex: label.messageIndex,
          platform: label.platform,
          sticker: settings.stickerEnabled
            ? {
                enabled: true,
                mode: settings.stickerMode,
                presetId: settings.stickerPresetId,
                customDataUrl: settings.stickerCustomDataUrl,
                renderStyle: settings.stickerRenderStyle,
                threshold: settings.stickerThreshold,
                side: settings.stickerSide,
                customerState: label.state,
                seedIndex: label.messageIndex,
              }
            : undefined,
          qr: settings.qrEnabled
            ? {
                enabled: true,
                input: settings.qrInput,
                caption: settings.qrCaption,
              }
            : undefined,
          promoText: settings.promoText,
        });
        return pngBytes;
      }
    );
  }, [orderedLabels, settings]);

  const triggerBlobDownload = (bytes: Uint8Array, fileName: string) => {
    const blob = new Blob([new Uint8Array(bytes)], {
      type: 'application/pdf',
    });
    const blobUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = fileName;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
    }, 1500);
  };

  const handleDownload = useCallback(async () => {
    setIsExporting(true);
    try {
      const pdfBytes = await buildComposedPdf();
      if (!pdfBytes) return;

      const fileName =
        settings.paperSize === '4x4'
          ? 'labels-4x4-sorted.pdf'
          : settings.paperSize === 'a4-4up'
            ? 'labels-a4-4up-sorted.pdf'
            : 'labels-4x6-sorted.pdf';
      triggerBlobDownload(pdfBytes, fileName);
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : 'Failed to generate the thermal PDF.'
      );
    } finally {
      setIsExporting(false);
    }
  }, [buildComposedPdf, settings.paperSize]);

  const handleDownloadPicklist = useCallback(async () => {
    if (orderedLabels.length === 0) return;
    setIsExporting(true);
    setExportError(null);
    try {
      const bytes = await buildPicklistPdf(orderedLabels, settings.paperSize);
      triggerBlobDownload(bytes, 'packing-picklist.pdf');
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : 'Failed to generate the picklist PDF.'
      );
    } finally {
      setIsExporting(false);
    }
  }, [orderedLabels, settings.paperSize]);

  const handlePrint = useCallback(async () => {
    setIsExporting(true);
    try {
      const pdfBytes = await buildComposedPdf();
      if (!pdfBytes) return;

      const blob = new Blob([new Uint8Array(pdfBytes)], {
        type: 'application/pdf',
      });
      const blobUrl = URL.createObjectURL(blob);
      const printWindow = window.open(blobUrl, '_blank');

      if (!printWindow) {
        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        iframe.src = blobUrl;
        iframe.onload = () => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch {
            // Browser print dialog could not be invoked automatically.
          } finally {
            setTimeout(() => {
              iframe.remove();
              URL.revokeObjectURL(blobUrl);
            }, 60000);
          }
        };
        document.body.appendChild(iframe);
      } else {
        setTimeout(() => {
          URL.revokeObjectURL(blobUrl);
        }, 60000);
      }
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : 'Failed to prepare the thermal PDF for printing.'
      );
    } finally {
      setIsExporting(false);
    }
  }, [buildComposedPdf]);

  const previewLabel = orderedLabels[0] ?? null;
  const previewPlatform: Platform = previewLabel
    ? previewLabel.platform
    : defaultPlatformHint === 'flipkart'
      ? 'flipkart'
      : 'meesho';
  const previewState = previewLabel?.state ?? null;
  const activePreviewMessageIndex = previewLabel
    ? previewLabel.messageIndex
    : previewMessageIndex;

  const handlePreviewReroll = useCallback(() => {
    if (previewLabel) {
      handleRerollMessage(previewLabel.id);
      return;
    }
    const lang = resolveLanguageForState(null, settings.languageMode);
    setPreviewMessageIndex(pickRandomMessageIndex(lang));
  }, [handleRerollMessage, previewLabel, settings.languageMode]);

  const isBusy = isParsing || isReparsing || isExporting;
  const fileCount = sourceSnapshot.size;
  const downloadCtaLabel =
    settings.paperSize === '4x4'
      ? 'Download 4×4 PDF'
      : settings.paperSize === 'a4-4up'
        ? 'Download A4 4-up PDF'
        : 'Download 4×6 PDF';

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Workspace Header Strip */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            100% Client-Side · Vector Sharp Barcodes
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {defaultPlatformHint === 'meesho'
              ? 'Meesho Thermal Label Cropper'
              : defaultPlatformHint === 'flipkart'
                ? 'Flipkart Thermal Label Cropper'
                : 'Meesho & Flipkart Thermal Label Cropper'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Crop A4 labels to 4×6&quot;, 4×4&quot;, or A4 4-up, sort Multi-SKU first,
            and stamp WhatsApp ASCII stickers, QR codes, and regional rating footers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={isBusy}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {downloadCtaLabel}
              {orderedLabels.length > 0 ? ` (${orderedLabels.length})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handlePrint()}
            disabled={isBusy}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print Labels</span>
          </button>
        </div>
      </header>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-6">
          <SettingsPanel
            settings={settings}
            onUpdateSetting={handleUpdateSetting}
            shopNameError={shopNameError}
            shopNameInputRef={shopNameInputRef}
            onShopNameBlur={() => setShopNameTouched(true)}
            qrError={qrError}
            qrInputRef={qrInputRef}
            onQrInputBlur={() => setQrTouched(true)}
            previewPlatform={previewPlatform}
            previewState={previewState}
            previewMessageIndex={activePreviewMessageIndex}
            onPreviewReroll={handlePreviewReroll}
            hasLabels={orderedLabels.length > 0}
            onShuffleAll={handleShuffleAll}
            isReparsing={isReparsing}
          />
        </div>

        <div className="min-w-0 space-y-5">
          <Dropzone
            onFilesSelected={(files) => void handleFilesSelected(files)}
            disabled={isParsing}
            hasFiles={fileCount > 0}
            fileCount={fileCount}
            platformHint={defaultPlatformHint}
            error={parseError}
          />

          {isParsing && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-xs">
              <Loader2 className="h-4 w-4 animate-spin text-slate-900" aria-hidden="true" />
              Reading shipping labels locally in your browser…
            </div>
          )}

          {duplicateOrderMap.size > 0 && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <p className="font-bold">
                    Duplicate Order IDs detected ({duplicateOrderMap.size})
                  </p>
                  <p className="mt-0.5 text-amber-800">
                    Repeated Order IDs:{' '}
                    {Array.from(duplicateOrderMap.keys()).slice(0, 5).join(', ')}
                    {duplicateOrderMap.size > 5 ? '…' : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemoveDuplicates}
                className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-bold text-amber-950 hover:bg-amber-100"
              >
                Remove Duplicates
              </button>
            </div>
          )}

          {exportError && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{exportError}</span>
            </p>
          )}

          {labels.length > 0 && (
            <>
              <SkuSummaryBar
                buckets={skuBuckets}
                totalLabels={orderedLabels.length}
                unfilteredTotal={labels.length}
                fileCount={fileCount}
                platformCounts={platformCounts}
                courierOptions={courierOptions}
                paymentCounts={paymentCounts}
                courierFilter={courierFilter}
                paymentFilter={paymentFilter}
                onCourierFilterChange={setCourierFilter}
                onPaymentFilterChange={setPaymentFilter}
                onDownloadPicklist={() => void handleDownloadPicklist()}
                onShuffleAll={handleShuffleAll}
                onClearAll={handleClearAll}
                footerEnabled={settings.footerEnabled}
                isBusy={isBusy}
              />

              {orderedLabels.length > 0 ? (
                <LabelPreviewGrid
                  labels={orderedLabels}
                  sourceFiles={sourceSnapshot}
                  settings={settings}
                  onRerollMessage={handleRerollMessage}
                />
              ) : (
                <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
                  No labels match the active Courier / Payment filter.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
