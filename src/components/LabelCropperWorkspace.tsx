'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Loader2,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useCropperSettings } from '@/hooks/useCropperSettings';
import { ensureLanguageFontsLoaded } from '@/lib/fontLoader';
import { renderFooterCanvasPng } from '@/lib/footerCanvas';
import {
  sortParsedLabels,
  summarizeSkus,
  validateCropSettings,
} from '@/lib/labelSort';
import { composeThermalPdf } from '@/lib/pdfComposer';
import { parsePdfFile } from '@/lib/pdfParser';
import {
  pickRandomMessageIndex,
  resolveLanguageForState,
} from '@/lib/stateLanguage';
import type {
  LanguageCode,
  MeeshoCropMode,
  ParsedLabelPage,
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
  const [isParsing, setIsParsing] = useState(false);
  const [isReparsing, setIsReparsing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [shopNameTouched, setShopNameTouched] = useState(false);
  const [exportAttempted, setExportAttempted] = useState(false);
  const [previewMessageIndex, setPreviewMessageIndex] = useState(0);

  const orderedLabels = useMemo(
    () => sortParsedLabels(labels, settings.sortMode),
    [labels, settings.sortMode]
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
      !validation.valid &&
      (shopNameTouched || exportAttempted)
  );
  const shopNameError = showShopNameError
    ? (validation.shopNameError ?? null)
    : null;

  const handleUpdateSetting = useCallback(
    <K extends keyof typeof settings>(key: K, value: (typeof settings)[K]) => {
      if (key === 'shopName') {
        setShopNameTouched(true);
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

    const currentLabels = labelsRef.current;
    const meeshoFileIds = Array.from(
      new Set(
        currentLabels
          .filter((label) => label.platform === 'meesho')
          .map((label) => label.fileId)
      )
    );
    if (meeshoFileIds.length === 0) {
      return;
    }

    const seq = ++reparseSeqRef.current;
    const epoch = sessionEpochRef.current;
    const nextMode = settings.meeshoMode;
    setIsReparsing(true);
    setParseError(null);

    const reparse = async () => {
      try {
        const reparsedByFile = new Map<string, ParsedLabelPage[]>();
        for (const fileId of meeshoFileIds) {
          const buffer = sourceFilesRef.current.get(fileId);
          const fileName = fileNamesRef.current.get(fileId);
          if (!buffer || !fileName) continue;

          const parsedPages = await parsePdfFile(
            buffer.slice(0),
            fileName,
            fileId,
            nextMode
          );
          if (seq !== reparseSeqRef.current || epoch !== sessionEpochRef.current) {
            return;
          }

          reparsedByFile.set(fileId, parsedPages);
        }

        if (seq !== reparseSeqRef.current || epoch !== sessionEpochRef.current) {
          return;
        }

        setLabels((prev) => {
          // Read messageIndex from latest state so shuffles/re-rolls during re-parse are preserved.
          const latestMessageIndexById = new Map<string, number>();
          for (const item of prev) {
            latestMessageIndexById.set(item.id, item.messageIndex);
          }

          const next: ParsedLabelPage[] = [];
          const emittedFileIds = new Set<string>();
          for (const item of prev) {
            const replacement = reparsedByFile.get(item.fileId);
            if (replacement) {
              if (!emittedFileIds.has(item.fileId)) {
                emittedFileIds.add(item.fileId);
                next.push(
                  ...replacement.map((page) => {
                    const prevIndex = latestMessageIndexById.get(page.id);
                    return prevIndex !== undefined
                      ? { ...page, messageIndex: prevIndex }
                      : page;
                  })
                );
              }
            } else {
              next.push(item);
            }
          }
          return next;
        });
      } catch (error) {
        if (seq === reparseSeqRef.current && epoch === sessionEpochRef.current) {
          setParseError(
            error instanceof Error
              ? `Failed to re-crop Meesho PDFs: ${error.message}`
              : 'Failed to re-crop Meesho PDFs.'
          );
        }
      } finally {
        if (seq === reparseSeqRef.current && epoch === sessionEpochRef.current) {
          setIsReparsing(false);
        }
      }
    };

    void reparse();
  }, [settings.meeshoMode]);

  // Preload webfont when languageMode or loaded labels change while footer is enabled.
  useEffect(() => {
    if (!settings.footerEnabled) return;
    const langs =
      labels.length > 0
        ? collectUniqueLanguages(labels, settings.languageMode)
        : [settings.languageMode === 'auto' ? 'en' : settings.languageMode];
    void ensureLanguageFontsLoaded(langs);
  }, [labels, settings.footerEnabled, settings.languageMode]);

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      const startedEpoch = sessionEpochRef.current;
      activeUploadsRef.current += 1;
      setIsParsing(true);
      setParseError(null);
      setExportError(null);

      interface PendingParsedFile {
        fileId: string;
        fileName: string;
        buffer: ArrayBuffer;
        modeUsed: MeeshoCropMode;
        pages: ParsedLabelPage[];
      }

      const pendingFiles: PendingParsedFile[] = [];
      const failedFiles: string[] = [];

      try {
        for (const file of files) {
          if (sessionEpochRef.current !== startedEpoch) return;
          const fileId = `file-${Date.now()}-${uploadCounterRef.current++}`;
          try {
            const buffer = await file.arrayBuffer();
            if (sessionEpochRef.current !== startedEpoch) return;

            let modeUsed = latestMeeshoModeRef.current;
            let parsedPages = await parsePdfFile(
              buffer.slice(0),
              file.name,
              fileId,
              modeUsed
            );
            if (sessionEpochRef.current !== startedEpoch) return;

            // If meeshoMode changed while parsing this file, re-parse before committing.
            while (
              parsedPages.some((page) => page.platform === 'meesho') &&
              latestMeeshoModeRef.current !== modeUsed
            ) {
              modeUsed = latestMeeshoModeRef.current;
              parsedPages = await parsePdfFile(
                buffer.slice(0),
                file.name,
                fileId,
                modeUsed
              );
              if (sessionEpochRef.current !== startedEpoch) return;
            }

            pendingFiles.push({
              fileId,
              fileName: file.name,
              buffer,
              modeUsed,
              pages: parsedPages,
            });
          } catch {
            if (sessionEpochRef.current !== startedEpoch) return;
            failedFiles.push(file.name);
          }
        }

        // Reconcile earlier files in a multi-file batch if meeshoMode toggled while later files parsed.
        let needsReconcile = pendingFiles.some(
          (entry) =>
            entry.pages.some((page) => page.platform === 'meesho') &&
            entry.modeUsed !== latestMeeshoModeRef.current
        );
        while (needsReconcile) {
          const targetMode = latestMeeshoModeRef.current;
          for (const entry of pendingFiles) {
            if (
              entry.pages.some((page) => page.platform === 'meesho') &&
              entry.modeUsed !== targetMode
            ) {
              try {
                const reparsed = await parsePdfFile(
                  entry.buffer.slice(0),
                  entry.fileName,
                  entry.fileId,
                  targetMode
                );
                if (sessionEpochRef.current !== startedEpoch) return;
                entry.modeUsed = targetMode;
                entry.pages = reparsed;
              } catch {
                if (sessionEpochRef.current !== startedEpoch) return;
                failedFiles.push(entry.fileName);
                entry.pages = [];
              }
            }
          }
          needsReconcile = pendingFiles.some(
            (entry) =>
              entry.pages.some((page) => page.platform === 'meesho') &&
              entry.modeUsed !== latestMeeshoModeRef.current
          );
        }

        if (sessionEpochRef.current !== startedEpoch) return;

        const newlyParsed: ParsedLabelPage[] = [];
        for (const entry of pendingFiles) {
          if (entry.pages.length === 0) continue;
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
          const lang = resolveLanguageForState(
            label.state,
            settings.languageMode
          );
          return {
            ...label,
            messageIndex: pickRandomMessageIndex(lang),
          };
        })
      );
    },
    [settings.languageMode]
  );

  const handleShuffleAll = useCallback(() => {
    setLabels((prev) =>
      prev.map((label) => {
        const lang = resolveLanguageForState(
          label.state,
          settings.languageMode
        );
        return {
          ...label,
          messageIndex: pickRandomMessageIndex(lang),
        };
      })
    );
  }, [settings.languageMode]);

  const handleClearAll = useCallback(() => {
    sessionEpochRef.current += 1;
    reparseSeqRef.current += 1;
    activeUploadsRef.current = 0;
    sourceFilesRef.current.clear();
    fileNamesRef.current.clear();
    setSourceSnapshot(new Map());
    setLabels([]);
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
      shopNameInputRef.current?.focus();
      return null;
    }

    if (orderedLabels.length === 0) {
      setExportError('Please upload at least one PDF label file first.');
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
        });
        return pngBytes;
      }
    );
  }, [orderedLabels, settings]);

  const handleDownload = useCallback(async () => {
    setIsExporting(true);
    try {
      const pdfBytes = await buildComposedPdf();
      if (!pdfBytes) return;

      const blob = new Blob([new Uint8Array(pdfBytes)], {
        type: 'application/pdf',
      });
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = 'labels-4x6-sorted.pdf';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 1500);
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : 'Failed to generate the 4×6 thermal PDF.'
      );
    } finally {
      setIsExporting(false);
    }
  }, [buildComposedPdf]);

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
          : 'Failed to prepare the 4×6 thermal PDF for printing.'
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
            Auto-crop A4 shipping labels to 4×6&quot;, sort Multi-SKU first, stamp SKUs,
            and add regional rating footers in 12 Indian languages.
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
              Download 4×6 PDF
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
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[350px_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-6">
          <SettingsPanel
            settings={settings}
            onUpdateSetting={handleUpdateSetting}
            shopNameError={shopNameError}
            shopNameInputRef={shopNameInputRef}
            onShopNameBlur={() => setShopNameTouched(true)}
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

          {exportError && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{exportError}</span>
            </p>
          )}

          {orderedLabels.length > 0 && (
            <>
              <SkuSummaryBar
                buckets={skuBuckets}
                totalLabels={orderedLabels.length}
                fileCount={fileCount}
                platformCounts={platformCounts}
                onShuffleAll={handleShuffleAll}
                onClearAll={handleClearAll}
                footerEnabled={settings.footerEnabled}
              />

              <LabelPreviewGrid
                labels={orderedLabels}
                sourceFiles={sourceSnapshot}
                settings={settings}
                onRerollMessage={handleRerollMessage}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
