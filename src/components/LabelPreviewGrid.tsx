'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Layers, MapPin, RefreshCw } from 'lucide-react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { ensureLanguageFontsLoaded } from '@/lib/fontLoader';
import {
  drawFooterOnCanvas,
  FOOTER_HEIGHT_PX,
  FOOTER_WIDTH_PX,
  type FooterQrOptions,
  type FooterStickerOptions,
} from '@/lib/footerCanvas';
import { formatBottomLeftSkuStamp } from '@/lib/labelSort';
import {
  computeLabelPlacement,
  PAGE_HEIGHT_PT,
  PAGE_WIDTH_PT,
  PAPER_DIMENSIONS,
  type PlacementRect,
} from '@/lib/pdfComposer';
import { getAllLanguages, resolveLanguageForState } from '@/lib/stateLanguage';
import { getStickerDataUrlForRender, loadStickerImage } from '@/lib/stickerEngine';
import type {
  CropBox,
  CropSettings,
  FooterFontSize,
  FooterStyle,
  LanguageCode,
  ParsedLabelPage,
  Platform,
} from '@/types/label';

export interface FooterCanvasPreviewProps {
  shopName: string;
  rating: number;
  showRating: boolean;
  style: FooterStyle;
  fontSize?: FooterFontSize;
  language: LanguageCode;
  messageIndex: number;
  platform: Platform;
  sticker?: FooterStickerOptions;
  qr?: FooterQrOptions;
  promoText?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Shared live Canvas footer preview reusing `drawFooterOnCanvas` directly
 * after ensuring the target Indic webfont and optional custom sticker image are loaded.
 */
export function FooterCanvasPreview({
  shopName,
  rating,
  showRating,
  style,
  fontSize = 'md',
  language,
  messageIndex,
  platform,
  sticker,
  qr,
  promoText,
  ariaLabel = 'Localized rating footer preview',
  className = 'block h-full w-full',
}: FooterCanvasPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    const renderFooter = async () => {
      let loadedImage: HTMLImageElement | null = null;
      try {
        const stickerUrl = sticker?.enabled
          ? getStickerDataUrlForRender({
              mode: sticker.mode,
              presetId: sticker.presetId,
              customDataUrl: sticker.customDataUrl,
              state: sticker.customerState,
              seedIndex: sticker.seedIndex,
              style: {
                darkColor: style === 'color' ? '#111827' : '#000000',
                lightColor: '#FFFFFF',
                accentColor: style === 'color' ? '#F3E5CE' : '#E5E7EB',
              },
            })
          : null;
        const [, img] = await Promise.all([
          ensureLanguageFontsLoaded([language]),
          stickerUrl ? loadStickerImage(stickerUrl) : Promise.resolve(null),
        ]);
        loadedImage = img;
      } catch {
        // Proceed with system fallback fonts if webfont loading fails.
      }

      if (cancelled || !canvasRef.current) {
        return;
      }

      try {
        drawFooterOnCanvas(canvasRef.current, {
          shopName,
          rating,
          showRating,
          style,
          fontSize,
          language,
          messageIndex,
          platform,
          sticker: sticker ? { ...sticker, loadedImage } : undefined,
          qr,
          promoText,
        });
      } catch {
        // Ignore missing 2D canvas context in non-browser/jsdom environments.
      }
    };

    void renderFooter();

    return () => {
      cancelled = true;
    };
  }, [
    shopName,
    rating,
    showRating,
    style,
    fontSize,
    language,
    messageIndex,
    platform,
    sticker,
    qr,
    promoText,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={FOOTER_WIDTH_PX}
      height={FOOTER_HEIGHT_PX}
      aria-label={ariaLabel}
      className={className}
    />
  );
}

interface CroppedPdfThumbnailProps {
  pdfPromise: Promise<PDFDocumentProxy | null> | null;
  pageIndex: number;
  cropBox: CropBox;
  label: ParsedLabelPage;
}

const THUMBNAIL_TARGET_WIDTH_PX = 520;

function CroppedPdfThumbnail({
  pdfPromise,
  pageIndex,
  cropBox,
  label,
}: CroppedPdfThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRenderTaskRef = useRef<{
    task: RenderTask;
    settled: Promise<void>;
    cancelled: boolean;
  } | null>(null);
  const activeRenderIdRef = useRef(0);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const renderId = ++activeRenderIdRef.current;
    const cancelEntry = (entry: { task: RenderTask; cancelled: boolean } | null) => {
      if (!entry || entry.cancelled) return;
      entry.cancelled = true;
      try {
        entry.task.cancel();
      } catch {
        // Ignore if the task already settled.
      }
    };

    const previousRender = activeRenderTaskRef.current;
    cancelEntry(previousRender);

    setRendered(false);

    if (!pdfPromise || cropBox.width <= 0 || cropBox.height <= 0) {
      return () => {
        cancelled = true;
      };
    }

    const renderCrop = async () => {
      try {
        if (previousRender) {
          await previousRender.settled;
        }
        if (cancelled || activeRenderIdRef.current !== renderId) return;

        const pdf = await pdfPromise;
        if (!pdf || cancelled || activeRenderIdRef.current !== renderId) return;

        const pageNumber = pageIndex + 1;
        if (pageNumber < 1 || pageNumber > pdf.numPages) return;

        const page = await pdf.getPage(pageNumber);
        let renderCompleted = false;
        try {
          if (
            cancelled ||
            activeRenderIdRef.current !== renderId ||
            !canvasRef.current
          ) {
            return;
          }

          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          const scale = THUMBNAIL_TARGET_WIDTH_PX / Math.max(1, cropBox.width);
          const viewport = page.getViewport({ scale });
          const rect = viewport.convertToViewportRectangle([
            cropBox.x,
            cropBox.y,
            cropBox.x + cropBox.width,
            cropBox.y + cropBox.height,
          ]);

          const left = Math.min(rect[0], rect[2]);
          const top = Math.min(rect[1], rect[3]);
          const width = Math.max(1, Math.round(Math.abs(rect[2] - rect[0])));
          const height = Math.max(1, Math.round(Math.abs(rect[3] - rect[1])));

          canvas.width = width;
          canvas.height = height;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);

          const renderTask = page.render({
            canvas,
            viewport,
            transform: [1, 0, 0, 1, -left, -top],
          });
          const settled = renderTask.promise.then(
            () => undefined,
            () => undefined
          );
          activeRenderTaskRef.current = { task: renderTask, settled, cancelled: false };

          try {
            await renderTask.promise;
            renderCompleted = true;
          } finally {
            if (activeRenderTaskRef.current?.task === renderTask) {
              activeRenderTaskRef.current = null;
            }
          }

          if (!cancelled && activeRenderIdRef.current === renderId) {
            setRendered(true);
          }
        } finally {
          // Only clean up page resources when this render actually finished as the active task,
          // never when aborted or superseded by an overlapping Strict Mode / mode-toggle render.
          if (
            renderCompleted &&
            !cancelled &&
            activeRenderIdRef.current === renderId &&
            typeof page.cleanup === 'function'
          ) {
            page.cleanup();
          }
        }
      } catch (err) {
        const isCancelledError =
          cancelled ||
          activeRenderIdRef.current !== renderId ||
          (err instanceof Error && err.name === 'RenderingCancelledException');
        if (!isCancelledError) {
          setRendered(false);
        }
      }
    };

    void renderCrop();

    return () => {
      cancelled = true;
      cancelEntry(activeRenderTaskRef.current);
    };
  }, [pdfPromise, pageIndex, cropBox.x, cropBox.y, cropBox.width, cropBox.height]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-white">
      <canvas
        ref={canvasRef}
        className={[
          'block h-full w-full object-contain',
          rendered ? 'opacity-100' : 'opacity-0',
        ].join(' ')}
      />
      {!rendered && (
        <div className="absolute inset-0 flex flex-col items-center justify-center border border-dashed border-slate-200 bg-slate-50/80 p-3 text-center">
          <FileText className="mb-1.5 h-5 w-5 text-slate-400" aria-hidden="true" />
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-700">
            {label.platform === 'unknown' ? 'PDF Page' : `${label.platform} Label`}
          </p>
          <p className="mt-0.5 max-w-full truncate text-[10px] text-slate-500">
            {label.orderId ?? `Page ${label.pageIndex + 1}`}
          </p>
          {label.courier && (
            <p className="mt-0.5 text-[10px] text-slate-400">{label.courier}</p>
          )}
        </div>
      )}
    </div>
  );
}

export interface LabelPreviewGridProps {
  labels: ParsedLabelPage[];
  sourceFiles: Map<string, ArrayBuffer>;
  settings: CropSettings;
  onRerollMessage: (labelId: string) => void;
}

const PLATFORM_BADGE_STYLES: Record<Platform, { label: string; className: string }> = {
  meesho: {
    label: 'Meesho',
    className: 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200',
  },
  flipkart: {
    label: 'Flipkart',
    className: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  unknown: {
    label: 'Unrecognized',
    className: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

function toRectPercentStyle(
  rect: PlacementRect,
  cellWidth = PAGE_WIDTH_PT,
  cellHeight = PAGE_HEIGHT_PT
): React.CSSProperties {
  return {
    left: `${(rect.x / cellWidth) * 100}%`,
    bottom: `${(rect.y / cellHeight) * 100}%`,
    width: `${(rect.width / cellWidth) * 100}%`,
    height: `${(rect.height / cellHeight) * 100}%`,
  };
}

export function LabelPreviewGrid({
  labels,
  sourceFiles,
  settings,
  onRerollMessage,
}: LabelPreviewGridProps) {
  const languageMap = useMemo(() => {
    const map = new Map<LanguageCode, string>();
    for (const lang of getAllLanguages()) {
      map.set(lang.code, lang.label);
    }
    return map;
  }, []);

  const [pdfPromisesByFileId, setPdfPromisesByFileId] = useState<
    Map<string, Promise<PDFDocumentProxy | null>>
  >(() => new Map());

  // Load one pdfjs-dist document promise per uploaded file buffer in a Strict-Mode-safe effect.
  useEffect(() => {
    let active = true;
    const nextMap = new Map<string, Promise<PDFDocumentProxy | null>>();

    for (const [fileId, buffer] of sourceFiles.entries()) {
      const promise = (async () => {
        try {
          const pdfjsLib = await import('pdfjs-dist');
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
          const dataCopy = new Uint8Array(buffer.slice(0));
          const pdf = await pdfjsLib.getDocument({ data: dataCopy }).promise;
          if (!active) {
            if (typeof pdf.destroy === 'function') {
              await pdf.destroy();
            }
            return null;
          }
          return pdf;
        } catch {
          return null;
        }
      })();
      nextMap.set(fileId, promise);
    }

    setPdfPromisesByFileId(nextMap);

    return () => {
      active = false;
      for (const promise of nextMap.values()) {
        void promise.then((pdf) => {
          if (pdf && typeof pdf.destroy === 'function') {
            return pdf.destroy();
          }
          return undefined;
        });
      }
    };
  }, [sourceFiles]);

  const cellDims =
    settings.paperSize === '4x4'
      ? PAPER_DIMENSIONS['4x4']
      : settings.paperSize === 'a4-4up'
        ? { width: 285.5, height: 409 }
        : PAPER_DIMENSIONS['4x6'];

  const previewTitle =
    settings.paperSize === '4x4'
      ? '4×4" Thermal Label Previews'
      : settings.paperSize === 'a4-4up'
        ? 'A4 4-up Quadrant Previews'
        : '4×6" Thermal Sheet Previews';

  const aspectClass =
    settings.paperSize === '4x4'
      ? 'aspect-square'
      : settings.paperSize === 'a4-4up'
        ? 'aspect-[285.5/409]'
        : 'aspect-[2/3]';

  const stickerOpts: FooterStickerOptions | undefined = useMemo(
    () =>
      settings.stickerEnabled
        ? {
            enabled: true,
            mode: settings.stickerMode,
            presetId: settings.stickerPresetId,
            customDataUrl: settings.stickerCustomDataUrl,
            renderStyle: settings.stickerRenderStyle,
            threshold: settings.stickerThreshold,
            side: settings.stickerSide,
          }
        : undefined,
    [
      settings.stickerEnabled,
      settings.stickerMode,
      settings.stickerPresetId,
      settings.stickerCustomDataUrl,
      settings.stickerRenderStyle,
      settings.stickerThreshold,
      settings.stickerSide,
    ]
  );

  const qrOpts: FooterQrOptions | undefined = useMemo(
    () =>
      settings.qrEnabled
        ? {
            enabled: true,
            input: settings.qrInput,
            caption: settings.qrCaption,
          }
        : undefined,
    [settings.qrEnabled, settings.qrInput, settings.qrCaption]
  );

  return (
    <section aria-label="Label Previews" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900">{previewTitle}</h2>
        <span className="text-xs text-slate-500">
          {settings.paperSize === 'a4-4up'
            ? '4 labels arranged per A4 sheet'
            : 'Exact output order shown below'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {labels.map((label, index) => {
          const resolvedLang = resolveLanguageForState(
            label.state,
            settings.languageMode
          );
          const fullLangLabel = languageMap.get(resolvedLang) ?? resolvedLang;
          const shortLangLabel = fullLangLabel.split(' (')[0] ?? fullLangLabel;
          const stateLabel = label.state ?? 'Unknown State';
          const platformMeta = PLATFORM_BADGE_STYLES[label.platform];
          const showQtyBadge = settings.qtyBadgeEnabled && label.totalQty > 1;
          const placement = computeLabelPlacement(
            label.cropBox,
            settings.footerEnabled,
            undefined,
            showQtyBadge,
            settings.paperSize
          );
          const skuStamp = formatBottomLeftSkuStamp(label);
          const pdfPromise = pdfPromisesByFileId.get(label.fileId) ?? null;

          return (
            <article
              key={label.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-xs"
            >
              {/* Card Header Badges */}
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    #{index + 1}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${platformMeta.className}`}
                  >
                    {platformMeta.label}
                  </span>
                  {label.paymentType !== 'unknown' && (
                    <span
                      className={[
                        'rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase',
                        label.paymentType === 'cod'
                          ? 'border-orange-200 bg-orange-50 text-orange-800'
                          : 'border-teal-200 bg-teal-50 text-teal-800',
                      ].join(' ')}
                    >
                      {label.paymentType}
                    </span>
                  )}
                  {label.isMultiSku && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      <Layers className="h-2.5 w-2.5" aria-hidden="true" />
                      Multi-SKU
                    </span>
                  )}
                </div>

                <span
                  title={`${stateLabel} → ${fullLangLabel}`}
                  className="inline-flex max-w-full items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800"
                >
                  <MapPin className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {stateLabel} → {shortLangLabel}
                  </span>
                </span>
              </div>

              {/* Exact Paper Cell Proportion */}
              <div
                className={`relative mx-auto w-full max-w-[300px] ${aspectClass} overflow-hidden rounded-lg border border-slate-300 bg-white shadow-inner`}
              >
                <div
                  style={toRectPercentStyle(
                    placement.labelRect,
                    cellDims.width,
                    cellDims.height
                  )}
                  className="absolute overflow-hidden"
                >
                  <CroppedPdfThumbnail
                    pdfPromise={pdfPromise}
                    pageIndex={label.pageIndex}
                    cropBox={label.cropBox}
                    label={label}
                  />
                </div>

                {settings.footerEnabled && placement.footerRect && (
                  <div
                    style={toRectPercentStyle(
                      placement.footerRect,
                      cellDims.width,
                      cellDims.height
                    )}
                    className="absolute overflow-hidden"
                  >
                    <FooterCanvasPreview
                      shopName={settings.shopName}
                      rating={settings.rating}
                      showRating={settings.showRating}
                      style={settings.footerStyle}
                      fontSize={settings.footerFontSize}
                      language={resolvedLang}
                      messageIndex={label.messageIndex}
                      platform={label.platform}
                      sticker={
                        stickerOpts
                          ? {
                              ...stickerOpts,
                              customerState: label.state,
                              seedIndex: label.messageIndex,
                            }
                          : undefined
                      }
                      qr={qrOpts}
                      promoText={settings.promoText}
                      ariaLabel={`Footer preview for label ${index + 1} (${shortLangLabel})`}
                      className="block h-full w-full"
                    />
                  </div>
                )}

                {settings.skuStampEnabled && (
                  <div
                    style={{
                      left: `${(placement.skuStampPos.x / cellDims.width) * 100}%`,
                      bottom: `${(placement.skuStampPos.y / cellDims.height) * 100}%`,
                      right: `${((showQtyBadge ? 64 : 6) / cellDims.width) * 100}%`,
                    }}
                    className="pointer-events-none absolute truncate font-bold leading-none text-black text-[8px] tracking-tight"
                    title={skuStamp}
                  >
                    {skuStamp}
                  </div>
                )}

                {showQtyBadge && placement.qtyBadgeRect && (
                  <div
                    style={toRectPercentStyle(
                      placement.qtyBadgeRect,
                      cellDims.width,
                      cellDims.height
                    )}
                    className="pointer-events-none absolute flex items-center justify-center rounded-xs bg-black px-1 text-[8px] font-extrabold leading-none text-white"
                  >
                    QTY: {label.totalQty}
                  </div>
                )}
              </div>

              {/* Card Footer Metadata & Re-roll */}
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                <div className="min-w-0">
                  <p
                    className="truncate text-[11px] font-medium text-slate-700"
                    title={label.fileName}
                  >
                    {label.fileName} · p.{label.pageIndex + 1}
                  </p>
                  {label.courier && (
                    <p className="truncate text-[10px] text-slate-400">
                      {label.courier}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onRerollMessage(label.id)}
                  disabled={!settings.footerEnabled}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  aria-label={`Re-roll message for label ${index + 1}`}
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  Re-roll
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
