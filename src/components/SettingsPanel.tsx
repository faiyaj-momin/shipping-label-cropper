'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  QrCode,
  RefreshCw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Star,
  Upload,
} from 'lucide-react';
import type { FooterQrOptions, FooterStickerOptions } from '@/lib/footerCanvas';
import { getAllLanguages, resolveLanguageForState } from '@/lib/stateLanguage';
import {
  MONUMENT_CATALOG,
  TEDDY_CATALOG,
  buildStickerSvgDataUrl,
  getStickerCatalogItem,
  prepareCustomStickerDataUrl,
  resolveMonumentForState,
} from '@/lib/stickerEngine';
import type {
  CropSettings,
  FooterFontSize,
  FooterStyle,
  MeeshoCropMode,
  PaperSize,
  Platform,
  SortMode,
  StickerCategory,
  StickerMode,
} from '@/types/label';
import { FooterCanvasPreview } from './LabelPreviewGrid';

export interface SettingsPanelProps {
  settings: CropSettings;
  onUpdateSetting: <K extends keyof CropSettings>(
    key: K,
    value: CropSettings[K]
  ) => void;
  shopNameError: string | null;
  shopNameInputRef: React.RefObject<HTMLInputElement | null>;
  onShopNameBlur?: () => void;
  qrError?: string | null;
  qrInputRef?: React.RefObject<HTMLInputElement | null>;
  onQrInputBlur?: () => void;
  previewPlatform?: Platform;
  previewState?: string | null;
  previewMessageIndex?: number;
  onPreviewReroll?: () => void;
  hasLabels?: boolean;
  onShuffleAll?: () => void;
  isReparsing?: boolean;
}

const PAPER_SIZE_OPTIONS: Array<{ value: PaperSize; label: string; hint: string }> = [
  { value: '4x6', label: '4×6"', hint: 'Standard' },
  { value: '4x4', label: '4×4"', hint: 'Square' },
  { value: 'a4-4up', label: 'A4 4-up', hint: '4/sheet' },
];

const MEESHO_MODE_OPTIONS: Array<{
  value: MeeshoCropMode;
  title: string;
  hint: string;
}> = [
  {
    value: 'label-invoice',
    title: 'Label + Tax Invoice',
    hint: 'Includes invoice below SKU table',
  },
  {
    value: 'label-only',
    title: 'Shipping Label Only',
    hint: 'Crops off tax invoice cleanly',
  },
];

const FOOTER_STYLE_OPTIONS: Array<{
  value: FooterStyle;
  title: string;
  hint: string;
}> = [
  {
    value: 'thermal-bw',
    title: 'Thermal B&W',
    hint: 'High-contrast pure black & white',
  },
  {
    value: 'color',
    title: 'Color',
    hint: 'Warm badge for inkjet / laser',
  },
];

const FOOTER_FONT_SIZE_OPTIONS: Array<{
  value: FooterFontSize;
  label: string;
  hint: string;
}> = [
  { value: 'sm', label: 'SM', hint: 'Compact' },
  { value: 'md', label: 'MD', hint: 'Default' },
  { value: 'lg', label: 'LG', hint: 'Larger' },
];

function shortLanguageLabel(fullLabel: string): string {
  return fullLabel.split(' (')[0] ?? fullLabel;
}

export function SettingsPanel({
  settings,
  onUpdateSetting,
  shopNameError,
  shopNameInputRef,
  onShopNameBlur,
  qrError = null,
  qrInputRef,
  onQrInputBlur,
  previewPlatform = 'meesho',
  previewState = null,
  previewMessageIndex = 0,
  onPreviewReroll,
  hasLabels = false,
  onShuffleAll,
  isReparsing = false,
}: SettingsPanelProps) {
  const [stickerUploadError, setStickerUploadError] = useState<string | null>(null);
  const [stickerTab, setStickerTab] = useState<StickerCategory>(() =>
    TEDDY_CATALOG.some((item) => item.id === settings.stickerPresetId)
      ? 'teddy'
      : 'monument'
  );
  const languages = useMemo(() => getAllLanguages(), []);
  const previewLanguage = useMemo(
    () => resolveLanguageForState(previewState, settings.languageMode),
    [previewState, settings.languageMode]
  );
  const previewLanguageMeta = useMemo(
    () => languages.find((lang) => lang.code === previewLanguage),
    [languages, previewLanguage]
  );
  const previewResolvedMonument = useMemo(
    () => getStickerCatalogItem(resolveMonumentForState(previewState)),
    [previewState]
  );

  const previewStickerOpts: FooterStickerOptions | undefined = useMemo(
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
            customerState: previewState,
            seedIndex: previewMessageIndex,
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
      previewState,
      previewMessageIndex,
    ]
  );

  const previewQrOpts: FooterQrOptions | undefined = useMemo(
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

  const handleStickerFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setStickerUploadError(null);
    try {
      const dataUrl = await prepareCustomStickerDataUrl(file);
      onUpdateSetting('stickerCustomDataUrl', dataUrl);
      onUpdateSetting('stickerMode', 'custom');
    } catch (err) {
      setStickerUploadError(
        err instanceof Error ? err.message : 'Could not load that image as a sticker.'
      );
    }
  };

  const paperBadgeLabel =
    settings.paperSize === '4x4'
      ? '4×4" Thermal'
      : settings.paperSize === 'a4-4up'
        ? 'A4 4-up'
        : '4×6" Thermal';

  return (
    <aside
      aria-label="Crop & Label Settings"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-slate-700" aria-hidden="true" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900">
            Crop &amp; Footer Settings
          </h2>
        </div>
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
          {paperBadgeLabel}
        </span>
      </div>

      {/* Paper Size Presets */}
      <fieldset className="space-y-1.5">
        <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Paper Size
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {PAPER_SIZE_OPTIONS.map((option) => {
            const selected = settings.paperSize === option.value;
            return (
              <label
                key={option.value}
                className={[
                  'flex cursor-pointer flex-col items-center rounded-lg border px-2 py-2 text-center transition-colors focus-within:ring-2 focus-within:ring-slate-900/30',
                  selected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name="paperSize"
                  value={option.value}
                  checked={selected}
                  onChange={() => onUpdateSetting('paperSize', option.value)}
                  className="sr-only"
                />
                <span className="text-xs font-bold leading-tight">{option.label}</span>
                <span
                  className={[
                    'mt-0.5 text-[10px] leading-tight',
                    selected ? 'text-slate-300' : 'text-slate-500',
                  ].join(' ')}
                >
                  {option.hint}
                </span>
              </label>
            );
          })}
        </div>
        {settings.paperSize === '4x4' && settings.meeshoMode === 'label-invoice' && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
            <span>4×4&quot; is tight for invoices.</span>
            <button
              type="button"
              onClick={() => onUpdateSetting('meeshoMode', 'label-only')}
              className="shrink-0 font-bold underline hover:text-amber-950"
            >
              Use Label Only
            </button>
          </div>
        )}
      </fieldset>

      {/* Meesho Crop Mode */}
      <fieldset className="space-y-2">
        <legend className="flex w-full items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
          <span>Meesho Crop Mode</span>
          {isReparsing && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium normal-case text-amber-700">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              Re-cropping…
            </span>
          )}
        </legend>
        <div className="grid grid-cols-1 gap-2">
          {MEESHO_MODE_OPTIONS.map((option) => {
            const selected = settings.meeshoMode === option.value;
            return (
              <label
                key={option.value}
                className={[
                  'flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors focus-within:ring-2 focus-within:ring-slate-900/30',
                  selected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name="meeshoMode"
                  value={option.value}
                  checked={selected}
                  onChange={() => onUpdateSetting('meeshoMode', option.value)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={[
                    'mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 flex items-center justify-center',
                    selected ? 'border-white' : 'border-slate-400',
                  ].join(' ')}
                >
                  {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold leading-tight">
                    {option.title}
                  </span>
                  <span
                    className={[
                      'mt-0.5 block text-[11px] leading-snug',
                      selected ? 'text-slate-300' : 'text-slate-500',
                    ].join(' ')}
                  >
                    {option.hint}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Sort Order */}
      <div className="space-y-1.5">
        <label
          htmlFor="sort-mode-select"
          className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
        >
          Sort Order
        </label>
        <select
          id="sort-mode-select"
          value={settings.sortMode}
          onChange={(event) => onUpdateSetting('sortMode', event.target.value as SortMode)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
        >
          <option value="sku-asc">Multi-SKU First + SKU A → Z</option>
          <option value="sku-desc">Multi-SKU First + SKU Z → A</option>
          <option value="courier-sku-asc">Courier → Multi-SKU → SKU A → Z</option>
          <option value="original">Original Order</option>
        </select>
      </div>

      {/* Packing Stamps & Picklist Toggles */}
      <div className="space-y-2">
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-slate-900">
              Bottom-Left SKU Stamp
            </span>
            <span className="block text-[11px] text-slate-500">
              Prints SKU &amp; qty along bottom margin
            </span>
          </span>
          <span className="relative inline-flex shrink-0 items-center">
            <input
              type="checkbox"
              role="switch"
              aria-label="Bottom-Left SKU Stamp"
              checked={settings.skuStampEnabled}
              onChange={(event) =>
                onUpdateSetting('skuStampEnabled', event.target.checked)
              }
              className="peer sr-only"
            />
            <span className="h-5 w-9 rounded-full bg-slate-300 transition-colors peer-checked:bg-slate-900 peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900/30" />
            <span className="pointer-events-none absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4" />
          </span>
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-slate-900">
              Bold [QTY &gt; 1] Badge
            </span>
            <span className="block text-[11px] text-slate-500">
              Highlights multi-piece orders on bottom-right
            </span>
          </span>
          <span className="relative inline-flex shrink-0 items-center">
            <input
              type="checkbox"
              role="switch"
              aria-label="Bold QTY Warning Badge"
              checked={settings.qtyBadgeEnabled}
              onChange={(event) =>
                onUpdateSetting('qtyBadgeEnabled', event.target.checked)
              }
              className="peer sr-only"
            />
            <span className="h-5 w-9 rounded-full bg-slate-300 transition-colors peer-checked:bg-slate-900 peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900/30" />
            <span className="pointer-events-none absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4" />
          </span>
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-slate-900">
              Include Picklist as Page 1
            </span>
            <span className="block text-[11px] text-slate-500">
              Prepend SKU pick summary to main PDF
            </span>
          </span>
          <span className="relative inline-flex shrink-0 items-center">
            <input
              type="checkbox"
              role="switch"
              aria-label="Include Picklist as Page 1"
              checked={settings.includePicklistPage}
              onChange={(event) =>
                onUpdateSetting('includePicklistPage', event.target.checked)
              }
              className="peer sr-only"
            />
            <span className="h-5 w-9 rounded-full bg-slate-300 transition-colors peer-checked:bg-slate-900 peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900/30" />
            <span className="pointer-events-none absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4" />
          </span>
        </label>
      </div>

      {/* Shop Name & Rating Footer Toggle + Controls */}
      <div className="space-y-4 border-t border-slate-100 pt-4">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-slate-900">
              Shop Name &amp; Rating Footer
            </span>
            <span className="block text-[11px] text-slate-500">
              Localized thank-you, sticker &amp; QR studio
            </span>
          </span>
          <span className="relative inline-flex shrink-0 items-center">
            <input
              type="checkbox"
              role="switch"
              aria-label="Shop Name & Rating Footer"
              checked={settings.footerEnabled}
              onChange={(event) =>
                onUpdateSetting('footerEnabled', event.target.checked)
              }
              className="peer sr-only"
            />
            <span className="h-5 w-9 rounded-full bg-slate-300 transition-colors peer-checked:bg-slate-900 peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900/30" />
            <span className="pointer-events-none absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4" />
          </span>
        </label>

        {settings.footerEnabled ? (
          <div className="space-y-4">
            {/* Shop Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="shop-name-input"
                className="flex items-center justify-between text-xs font-semibold text-slate-800"
              >
                <span>
                  Shop Name <span className="text-red-600">*</span>
                </span>
                <span className="text-[11px] font-normal text-slate-400">Required</span>
              </label>
              <input
                ref={shopNameInputRef}
                id="shop-name-input"
                type="text"
                value={settings.shopName}
                onChange={(event) => onUpdateSetting('shopName', event.target.value)}
                onBlur={onShopNameBlur}
                placeholder="Enter your store name"
                aria-invalid={Boolean(shopNameError)}
                aria-describedby={shopNameError ? 'shop-name-error' : undefined}
                className={[
                  'w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2',
                  shopNameError
                    ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-200'
                    : 'border-slate-300 bg-white focus:border-slate-900 focus:ring-slate-900/10',
                ].join(' ')}
              />
              {shopNameError && (
                <p
                  id="shop-name-error"
                  role="alert"
                  className="flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{shopNameError}</span>
                </p>
              )}
            </div>

            {/* Footer Style */}
            <fieldset className="space-y-1.5">
              <legend className="text-xs font-semibold text-slate-800">
                Footer Style
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {FOOTER_STYLE_OPTIONS.map((option) => {
                  const selected = settings.footerStyle === option.value;
                  return (
                    <label
                      key={option.value}
                      className={[
                        'flex cursor-pointer flex-col rounded-lg border px-2.5 py-2 transition-colors focus-within:ring-2 focus-within:ring-slate-900/30',
                        selected
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300',
                      ].join(' ')}
                    >
                      <input
                        type="radio"
                        name="footerStyle"
                        value={option.value}
                        checked={selected}
                        onChange={() => onUpdateSetting('footerStyle', option.value)}
                        className="sr-only"
                      />
                      <span className="text-xs font-semibold leading-tight">
                        {option.title}
                      </span>
                      <span
                        className={[
                          'mt-0.5 text-[10px] leading-tight',
                          selected ? 'text-slate-300' : 'text-slate-500',
                        ].join(' ')}
                      >
                        {option.hint}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Footer Font Size */}
            <fieldset className="space-y-1.5">
              <legend className="text-xs font-semibold text-slate-800">
                Footer Font Size
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {FOOTER_FONT_SIZE_OPTIONS.map((option) => {
                  const selected = settings.footerFontSize === option.value;
                  return (
                    <label
                      key={option.value}
                      className={[
                        'flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors focus-within:ring-2 focus-within:ring-slate-900/30',
                        selected
                          ? 'border-slate-900 bg-slate-900 font-bold text-white'
                          : 'border-slate-200 bg-slate-50/70 font-semibold text-slate-800 hover:border-slate-300',
                      ].join(' ')}
                    >
                      <input
                        type="radio"
                        name="footerFontSize"
                        value={option.value}
                        checked={selected}
                        onChange={() => onUpdateSetting('footerFontSize', option.value)}
                        className="sr-only"
                      />
                      <span>{option.label}</span>
                      <span
                        className={[
                          'text-[10px] font-normal',
                          selected ? 'text-slate-300' : 'text-slate-500',
                        ].join(' ')}
                      >
                        {option.hint}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Star Rating */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={settings.showRating}
                    onChange={(event) =>
                      onUpdateSetting('showRating', event.target.checked)
                    }
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-slate-900"
                  />
                  <span>Show Star Rating</span>
                </label>
                {settings.showRating && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-xs font-bold text-slate-900 border border-slate-200">
                    <Star
                      className="h-3 w-3 fill-amber-400 text-amber-500"
                      aria-hidden="true"
                    />
                    {settings.rating.toFixed(1)} / 5
                  </span>
                )}
              </div>

              {settings.showRating && (
                <div className="flex items-center gap-2.5">
                  <input
                    type="range"
                    aria-label="Shop rating slider"
                    min={0}
                    max={5}
                    step={0.1}
                    value={settings.rating}
                    onChange={(event) =>
                      onUpdateSetting('rating', Number.parseFloat(event.target.value))
                    }
                    className="h-1.5 flex-1 cursor-pointer accent-slate-900"
                  />
                  <input
                    type="number"
                    aria-label="Shop rating value"
                    min={0}
                    max={5}
                    step={0.1}
                    value={settings.rating}
                    onChange={(event) => {
                      const next = Number.parseFloat(event.target.value);
                      if (Number.isFinite(next)) {
                        onUpdateSetting('rating', next);
                      }
                    }}
                    className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-center text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Language Mode */}
            <div className="space-y-1.5">
              <label
                htmlFor="language-mode-select"
                className="block text-xs font-semibold text-slate-800"
              >
                Language Mode
              </label>
              <select
                id="language-mode-select"
                value={settings.languageMode}
                onChange={(event) =>
                  onUpdateSetting(
                    'languageMode',
                    event.target.value as CropSettings['languageMode']
                  )
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="auto">Auto by Customer State</option>
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            {/* WhatsApp / ASCII Sticker Studio */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <label className="flex cursor-pointer items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Sparkles className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
                  <span>WhatsApp / ASCII Sticker</span>
                </span>
                <span className="relative inline-flex shrink-0 items-center">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label="Enable Footer Sticker"
                    checked={settings.stickerEnabled}
                    onChange={(event) =>
                      onUpdateSetting('stickerEnabled', event.target.checked)
                    }
                    className="peer sr-only"
                  />
                  <span className="h-5 w-9 rounded-full bg-slate-300 transition-colors peer-checked:bg-slate-900 peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900/30" />
                  <span className="pointer-events-none absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4" />
                </span>
              </label>

              {settings.stickerEnabled && (
                <div className="space-y-2.5 pt-1">
                  {/* Selection Mode: Auto Monument / Random Teddy / Pick / Upload */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'auto-monument', label: 'Auto by State' },
                        { id: 'random-teddy', label: 'Random Teddy' },
                        { id: 'preset', label: 'Pick Sticker' },
                        { id: 'custom', label: 'Upload Image' },
                      ] as Array<{ id: StickerMode; label: string }>
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => onUpdateSetting('stickerMode', mode.id)}
                        className={[
                          'rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors',
                          settings.stickerMode === mode.id
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
                        ].join(' ')}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>

                  {settings.stickerMode === 'auto-monument' && (
                    <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-2">
                      <img
                        src={buildStickerSvgDataUrl(previewResolvedMonument.id)}
                        alt=""
                        className="h-11 w-11 shrink-0 rounded-md border border-slate-200 bg-slate-50 object-contain p-0.5"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-900">
                          Ministry of Culture Heritage Auto-Match
                        </p>
                        <p className="text-[10px] leading-snug text-slate-500">
                          Automatically prints the buyer&apos;s state landmark (e.g.{' '}
                          <span className="font-semibold text-slate-700">
                            {previewResolvedMonument.badgeText}
                          </span>
                          ).
                        </p>
                      </div>
                    </div>
                  )}

                  {settings.stickerMode === 'random-teddy' && (
                    <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2">
                      <p className="text-[11px] font-semibold text-slate-900">
                        Varied Teddy Bear Stickers per Order
                      </p>
                      <div className="grid grid-cols-6 gap-1">
                        {TEDDY_CATALOG.map((teddy) => (
                          <img
                            key={teddy.id}
                            src={buildStickerSvgDataUrl(teddy.id)}
                            alt={teddy.title}
                            title={teddy.title}
                            className="h-9 w-full rounded border border-slate-200 bg-slate-50 object-contain p-0.5"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {settings.stickerMode === 'preset' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-0.5">
                        <button
                          type="button"
                          onClick={() => setStickerTab('monument')}
                          className={[
                            'rounded-md px-2 py-1 text-[11px] font-semibold transition-colors',
                            stickerTab === 'monument'
                              ? 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900',
                          ].join(' ')}
                        >
                          Monuments ({MONUMENT_CATALOG.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setStickerTab('teddy')}
                          className={[
                            'rounded-md px-2 py-1 text-[11px] font-semibold transition-colors',
                            stickerTab === 'teddy'
                              ? 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900',
                          ].join(' ')}
                        >
                          Teddy Bears ({TEDDY_CATALOG.length})
                        </button>
                      </div>

                      <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto pr-0.5">
                        {(stickerTab === 'monument' ? MONUMENT_CATALOG : TEDDY_CATALOG).map(
                          (preset) => {
                            const active = settings.stickerPresetId === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => onUpdateSetting('stickerPresetId', preset.id)}
                                className={[
                                  'flex items-center gap-2 rounded-lg border p-1.5 text-left transition-colors',
                                  active
                                    ? 'border-slate-900 bg-slate-900 text-white'
                                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300',
                                ].join(' ')}
                              >
                                <img
                                  src={buildStickerSvgDataUrl(preset.id)}
                                  alt=""
                                  className="h-9 w-9 shrink-0 rounded border border-slate-200 bg-white object-contain p-0.5"
                                />
                                <span className="min-w-0">
                                  <span className="block truncate text-[11px] font-semibold leading-tight">
                                    {preset.title}
                                  </span>
                                  <span className="block truncate text-[9.5px] opacity-75">
                                    {preset.stateLabel ?? preset.badgeText}
                                  </span>
                                </span>
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  {settings.stickerMode === 'custom' && (
                    <div className="space-y-1.5">
                      <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-slate-400">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {settings.stickerCustomDataUrl
                            ? 'Replace Sticker (.webp / .png / .jpg)'
                            : 'Upload WhatsApp Sticker / Logo'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/webp,image/jpeg"
                          onChange={(e) => void handleStickerFileChange(e)}
                          className="sr-only"
                        />
                      </label>
                      {settings.stickerCustomDataUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSetting('stickerCustomDataUrl', null);
                            onUpdateSetting('stickerMode', 'auto-monument');
                          }}
                          className="text-[11px] font-medium text-red-600 hover:underline"
                        >
                          Remove uploaded image
                        </button>
                      )}
                      {stickerUploadError && (
                        <p className="text-[11px] font-medium text-red-600">
                          {stickerUploadError}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Render Style (Dither vs ASCII) & Side */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      aria-label="Sticker Render Style"
                      value={settings.stickerRenderStyle}
                      onChange={(e) =>
                        onUpdateSetting(
                          'stickerRenderStyle',
                          e.target.value as CropSettings['stickerRenderStyle']
                        )
                      }
                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800"
                    >
                      <option value="dither">Thermal Dither</option>
                      <option value="ascii">ASCII Art</option>
                    </select>

                    <select
                      aria-label="Sticker Side"
                      value={settings.stickerSide}
                      onChange={(e) =>
                        onUpdateSetting(
                          'stickerSide',
                          e.target.value as CropSettings['stickerSide']
                        )
                      }
                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800"
                    >
                      <option value="left">Left Side</option>
                      <option value="right">Right Side</option>
                    </select>
                  </div>

                  {settings.stickerMode === 'custom' && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold text-slate-600">
                        Contrast
                      </span>
                      <input
                        type="range"
                        aria-label="Sticker contrast threshold"
                        min={40}
                        max={220}
                        step={4}
                        value={settings.stickerThreshold}
                        onChange={(e) =>
                          onUpdateSetting('stickerThreshold', Number(e.target.value))
                        }
                        className="h-1 flex-1 cursor-pointer accent-slate-900"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* WhatsApp / Support QR Code */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <label className="flex cursor-pointer items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <QrCode className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
                  <span>WhatsApp / Support QR</span>
                </span>
                <span className="relative inline-flex shrink-0 items-center">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label="Enable WhatsApp Support QR"
                    checked={settings.qrEnabled}
                    onChange={(event) =>
                      onUpdateSetting('qrEnabled', event.target.checked)
                    }
                    className="peer sr-only"
                  />
                  <span className="h-5 w-9 rounded-full bg-slate-300 transition-colors peer-checked:bg-slate-900 peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900/30" />
                  <span className="pointer-events-none absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4" />
                </span>
              </label>

              {settings.qrEnabled && (
                <div className="space-y-2 pt-1">
                  <input
                    ref={qrInputRef}
                    type="text"
                    aria-label="WhatsApp Number or URL"
                    value={settings.qrInput}
                    onChange={(e) => onUpdateSetting('qrInput', e.target.value)}
                    onBlur={onQrInputBlur}
                    placeholder="10-digit WhatsApp or https://..."
                    aria-invalid={Boolean(qrError)}
                    className={[
                      'w-full rounded-lg border px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2',
                      qrError
                        ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-200'
                        : 'border-slate-300 bg-white focus:border-slate-900 focus:ring-slate-900/10',
                    ].join(' ')}
                  />
                  {qrError && (
                    <p
                      role="alert"
                      className="flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2 py-1.5 text-[11px] font-medium text-red-700"
                    >
                      <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{qrError}</span>
                    </p>
                  )}
                  <input
                    type="text"
                    aria-label="QR Caption"
                    value={settings.qrCaption}
                    onChange={(e) => onUpdateSetting('qrCaption', e.target.value)}
                    placeholder="Caption (e.g. WhatsApp Support)"
                    maxLength={24}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Promo / Coupon Line */}
            <div className="space-y-1.5">
              <label
                htmlFor="promo-text-input"
                className="block text-xs font-semibold text-slate-800"
              >
                Promo / Coupon Line <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                id="promo-text-input"
                type="text"
                value={settings.promoText}
                onChange={(e) => onUpdateSetting('promoText', e.target.value)}
                placeholder="e.g. USE CODE SAVE10 FOR 10% OFF"
                maxLength={60}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>

            {/* Live Footer Style Preview */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                    Live Footer Preview
                  </p>
                  <p className="truncate text-[10px] text-slate-500">
                    {settings.languageMode === 'auto'
                      ? `Auto → ${shortLanguageLabel(previewLanguageMeta?.label ?? 'English')}`
                      : previewLanguageMeta?.label ?? previewLanguage}{' '}
                    · {settings.footerStyle === 'thermal-bw' ? 'Thermal B&W' : 'Color'}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {onPreviewReroll && (
                    <button
                      type="button"
                      onClick={onPreviewReroll}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                      title="Preview another localized message"
                    >
                      <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
                      Try msg
                    </button>
                  )}
                  {hasLabels && onShuffleAll && (
                    <button
                      type="button"
                      onClick={onShuffleAll}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                      title="Randomize messages across all labels"
                    >
                      <Shuffle className="h-2.5 w-2.5" aria-hidden="true" />
                      All
                    </button>
                  )}
                </div>
              </div>
              <div className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-2xs">
                <FooterCanvasPreview
                  shopName={settings.shopName}
                  rating={settings.rating}
                  showRating={settings.showRating}
                  style={settings.footerStyle}
                  fontSize={settings.footerFontSize}
                  language={previewLanguage}
                  messageIndex={previewMessageIndex}
                  platform={previewPlatform}
                  sticker={previewStickerOpts}
                  qr={previewQrOpts}
                  promoText={settings.promoText}
                  ariaLabel="Live footer style preview"
                  className="block w-full h-auto"
                />
              </div>
              {!settings.shopName.trim() && (
                <p className="text-[10px] text-slate-500">
                  Type your Shop Name above to preview your store header on the label.
                </p>
              )}
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
            Footer disabled — exported labels will contain only the cropped shipping label
            {settings.skuStampEnabled ? ' and bottom-left SKU stamp' : ''}.
          </p>
        )}
      </div>
    </aside>
  );
}
