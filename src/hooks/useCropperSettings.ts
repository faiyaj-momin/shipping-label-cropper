'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { validateCropSettings, type CropSettingsValidationResult } from '@/lib/labelSort';
import { getAllLanguages } from '@/lib/stateLanguage';
import { ALL_STICKER_CATALOG } from '@/lib/stickerSvgLibrary';
import type {
  CropSettings,
  FooterFontSize,
  FooterStyle,
  LanguageCode,
  MeeshoCropMode,
  PaperSize,
  SortMode,
  StickerMode,
  StickerPresetId,
  StickerRenderStyle,
  StickerSide,
} from '@/types/label';

export const CROPPER_SETTINGS_STORAGE_KEY = 'label-cropper:settings:v1';

export const DEFAULT_CROP_SETTINGS: CropSettings = {
  meeshoMode: 'label-invoice',
  paperSize: '4x6',
  sortMode: 'sku-asc',
  skuStampEnabled: true,
  qtyBadgeEnabled: true,
  includePicklistPage: false,
  footerEnabled: true,
  shopName: '',
  rating: 4.3,
  showRating: true,
  footerStyle: 'thermal-bw',
  footerFontSize: 'md',
  languageMode: 'auto',
  stickerEnabled: false,
  stickerMode: 'auto-monument',
  stickerPresetId: 'taj-mahal',
  stickerCustomDataUrl: null,
  stickerRenderStyle: 'dither',
  stickerThreshold: 128,
  stickerSide: 'left',
  qrEnabled: false,
  qrInput: '',
  qrCaption: 'WhatsApp Support',
  promoText: '',
};

const VALID_MEESHO_MODES = new Set<MeeshoCropMode>(['label-invoice', 'label-only']);
const VALID_PAPER_SIZES = new Set<PaperSize>(['4x6', '4x4', 'a4-4up']);
const VALID_SORT_MODES = new Set<SortMode>([
  'sku-asc',
  'sku-desc',
  'courier-sku-asc',
  'original',
]);
const VALID_FOOTER_STYLES = new Set<FooterStyle>(['thermal-bw', 'color']);
const VALID_FOOTER_FONT_SIZES = new Set<FooterFontSize>(['sm', 'md', 'lg']);
const VALID_STICKER_MODES = new Set<StickerMode>([
  'auto-monument',
  'random-teddy',
  'preset',
  'custom',
]);
const VALID_STICKER_STYLES = new Set<StickerRenderStyle>(['dither', 'ascii']);
const VALID_STICKER_SIDES = new Set<StickerSide>(['left', 'right']);
const VALID_STICKER_PRESETS = new Set<StickerPresetId>(
  ALL_STICKER_CATALOG.map((item) => item.id)
);

const LEGACY_STICKER_MIGRATION: Record<string, StickerPresetId> = {
  'happy-box': 'teddy-gift',
  namaste: 'teddy-namaste',
  'five-star': 'teddy-star',
  'thumbs-up': 'teddy-thumbsup',
  'thank-you-heart': 'teddy-heart',
  'kaomoji-sparkle': 'teddy-wave',
};
const VALID_LANGUAGE_CODES = new Set<LanguageCode>(
  getAllLanguages().map((lang) => lang.code)
);

function sanitizeSettings(raw: unknown): CropSettings {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_CROP_SETTINGS;
  }

  const candidate = raw as Partial<Record<keyof CropSettings, unknown>>;

  const meeshoMode: MeeshoCropMode =
    typeof candidate.meeshoMode === 'string' &&
    VALID_MEESHO_MODES.has(candidate.meeshoMode as MeeshoCropMode)
      ? (candidate.meeshoMode as MeeshoCropMode)
      : DEFAULT_CROP_SETTINGS.meeshoMode;

  const paperSize: PaperSize =
    typeof candidate.paperSize === 'string' &&
    VALID_PAPER_SIZES.has(candidate.paperSize as PaperSize)
      ? (candidate.paperSize as PaperSize)
      : DEFAULT_CROP_SETTINGS.paperSize;

  const sortMode: SortMode =
    typeof candidate.sortMode === 'string' &&
    VALID_SORT_MODES.has(candidate.sortMode as SortMode)
      ? (candidate.sortMode as SortMode)
      : DEFAULT_CROP_SETTINGS.sortMode;

  const footerStyle: FooterStyle =
    typeof candidate.footerStyle === 'string' &&
    VALID_FOOTER_STYLES.has(candidate.footerStyle as FooterStyle)
      ? (candidate.footerStyle as FooterStyle)
      : DEFAULT_CROP_SETTINGS.footerStyle;

  const footerFontSize: FooterFontSize =
    typeof candidate.footerFontSize === 'string' &&
    VALID_FOOTER_FONT_SIZES.has(candidate.footerFontSize as FooterFontSize)
      ? (candidate.footerFontSize as FooterFontSize)
      : DEFAULT_CROP_SETTINGS.footerFontSize;

  const languageMode: LanguageCode | 'auto' =
    candidate.languageMode === 'auto' ||
    (typeof candidate.languageMode === 'string' &&
      VALID_LANGUAGE_CODES.has(candidate.languageMode as LanguageCode))
      ? (candidate.languageMode as LanguageCode | 'auto')
      : DEFAULT_CROP_SETTINGS.languageMode;

  const parsedRating =
    typeof candidate.rating === 'number' && Number.isFinite(candidate.rating)
      ? Math.min(5, Math.max(0, Math.round(candidate.rating * 10) / 10))
      : DEFAULT_CROP_SETTINGS.rating;

  const parsedThreshold =
    typeof candidate.stickerThreshold === 'number' &&
    Number.isFinite(candidate.stickerThreshold)
      ? Math.min(220, Math.max(40, Math.round(candidate.stickerThreshold)))
      : DEFAULT_CROP_SETTINGS.stickerThreshold;

  const stickerMode: StickerMode =
    typeof candidate.stickerMode === 'string' &&
    VALID_STICKER_MODES.has(candidate.stickerMode as StickerMode)
      ? (candidate.stickerMode as StickerMode)
      : DEFAULT_CROP_SETTINGS.stickerMode;

  const rawPresetId = typeof candidate.stickerPresetId === 'string' ? candidate.stickerPresetId : '';
  const migratedPresetId = LEGACY_STICKER_MIGRATION[rawPresetId] ?? rawPresetId;
  const stickerPresetId: StickerPresetId = VALID_STICKER_PRESETS.has(
    migratedPresetId as StickerPresetId
  )
    ? (migratedPresetId as StickerPresetId)
    : DEFAULT_CROP_SETTINGS.stickerPresetId;

  const stickerRenderStyle: StickerRenderStyle =
    typeof candidate.stickerRenderStyle === 'string' &&
    VALID_STICKER_STYLES.has(candidate.stickerRenderStyle as StickerRenderStyle)
      ? (candidate.stickerRenderStyle as StickerRenderStyle)
      : DEFAULT_CROP_SETTINGS.stickerRenderStyle;

  const stickerSide: StickerSide =
    typeof candidate.stickerSide === 'string' &&
    VALID_STICKER_SIDES.has(candidate.stickerSide as StickerSide)
      ? (candidate.stickerSide as StickerSide)
      : DEFAULT_CROP_SETTINGS.stickerSide;

  const stickerCustomDataUrl =
    typeof candidate.stickerCustomDataUrl === 'string' &&
    candidate.stickerCustomDataUrl.startsWith('data:image/') &&
    candidate.stickerCustomDataUrl.length <= 250_000
      ? candidate.stickerCustomDataUrl
      : null;

  return {
    meeshoMode,
    paperSize,
    sortMode,
    skuStampEnabled:
      typeof candidate.skuStampEnabled === 'boolean'
        ? candidate.skuStampEnabled
        : DEFAULT_CROP_SETTINGS.skuStampEnabled,
    qtyBadgeEnabled:
      typeof candidate.qtyBadgeEnabled === 'boolean'
        ? candidate.qtyBadgeEnabled
        : DEFAULT_CROP_SETTINGS.qtyBadgeEnabled,
    includePicklistPage:
      typeof candidate.includePicklistPage === 'boolean'
        ? candidate.includePicklistPage
        : DEFAULT_CROP_SETTINGS.includePicklistPage,
    footerEnabled:
      typeof candidate.footerEnabled === 'boolean'
        ? candidate.footerEnabled
        : DEFAULT_CROP_SETTINGS.footerEnabled,
    shopName:
      typeof candidate.shopName === 'string'
        ? candidate.shopName
        : DEFAULT_CROP_SETTINGS.shopName,
    rating: parsedRating,
    showRating:
      typeof candidate.showRating === 'boolean'
        ? candidate.showRating
        : DEFAULT_CROP_SETTINGS.showRating,
    footerStyle,
    footerFontSize,
    languageMode,
    stickerEnabled:
      typeof candidate.stickerEnabled === 'boolean'
        ? candidate.stickerEnabled
        : DEFAULT_CROP_SETTINGS.stickerEnabled,
    stickerMode,
    stickerPresetId,
    stickerCustomDataUrl,
    stickerRenderStyle,
    stickerThreshold: parsedThreshold,
    stickerSide,
    qrEnabled:
      typeof candidate.qrEnabled === 'boolean'
        ? candidate.qrEnabled
        : DEFAULT_CROP_SETTINGS.qrEnabled,
    qrInput:
      typeof candidate.qrInput === 'string'
        ? candidate.qrInput
        : DEFAULT_CROP_SETTINGS.qrInput,
    qrCaption:
      typeof candidate.qrCaption === 'string'
        ? candidate.qrCaption
        : DEFAULT_CROP_SETTINGS.qrCaption,
    promoText:
      typeof candidate.promoText === 'string'
        ? candidate.promoText
        : DEFAULT_CROP_SETTINGS.promoText,
  };
}

function readStoredSettings(): CropSettings | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(CROPPER_SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeStoredSettings(settings: CropSettings): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(
      CROPPER_SETTINGS_STORAGE_KEY,
      JSON.stringify(settings)
    );
  } catch {
    // Ignore storage quota or private-mode security errors.
  }
}

export interface UseCropperSettingsResult {
  settings: CropSettings;
  setSettings: React.Dispatch<React.SetStateAction<CropSettings>>;
  updateSetting: <K extends keyof CropSettings>(
    key: K,
    value: CropSettings[K]
  ) => void;
  resetSettings: () => void;
  validation: CropSettingsValidationResult;
}

/**
 * Manages thermal cropper settings with hydration-safe localStorage persistence.
 * Shop name defaults to empty ('') so sellers always enter their own or toggle footer off.
 */
export function useCropperSettings(): UseCropperSettingsResult {
  const [settings, setSettingsState] = useState<CropSettings>(DEFAULT_CROP_SETTINGS);
  const [isHydrated, setIsHydrated] = useState(false);
  const hasUserChangedRef = useRef(false);

  useEffect(() => {
    const stored = readStoredSettings();
    if (stored && !hasUserChangedRef.current) {
      setSettingsState(stored);
    }
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    writeStoredSettings(settings);
  }, [isHydrated, settings]);

  const setSettings = useCallback<React.Dispatch<React.SetStateAction<CropSettings>>>(
    (updater) => {
      hasUserChangedRef.current = true;
      setSettingsState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        return sanitizeSettings(next);
      });
    },
    []
  );

  const updateSetting = useCallback(
    <K extends keyof CropSettings>(key: K, value: CropSettings[K]) => {
      hasUserChangedRef.current = true;
      setSettingsState((prev) => sanitizeSettings({ ...prev, [key]: value }));
    },
    []
  );

  const resetSettings = useCallback(() => {
    hasUserChangedRef.current = true;
    setSettingsState(DEFAULT_CROP_SETTINGS);
  }, []);

  const validation = useMemo(() => validateCropSettings(settings), [settings]);

  return {
    settings,
    setSettings,
    updateSetting,
    resetSettings,
    validation,
  };
}
