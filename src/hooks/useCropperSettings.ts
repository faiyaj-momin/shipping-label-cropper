'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { validateCropSettings, type CropSettingsValidationResult } from '@/lib/labelSort';
import { getAllLanguages } from '@/lib/stateLanguage';
import type {
  CropSettings,
  FooterFontSize,
  FooterStyle,
  LanguageCode,
  MeeshoCropMode,
  SortMode,
} from '@/types/label';

export const CROPPER_SETTINGS_STORAGE_KEY = 'label-cropper:settings:v1';

export const DEFAULT_CROP_SETTINGS: CropSettings = {
  meeshoMode: 'label-invoice',
  sortMode: 'sku-asc',
  skuStampEnabled: true,
  footerEnabled: true,
  shopName: '',
  rating: 4.3,
  showRating: true,
  footerStyle: 'thermal-bw',
  footerFontSize: 'md',
  languageMode: 'auto',
};

const VALID_MEESHO_MODES = new Set<MeeshoCropMode>(['label-invoice', 'label-only']);
const VALID_SORT_MODES = new Set<SortMode>(['sku-asc', 'sku-desc', 'original']);
const VALID_FOOTER_STYLES = new Set<FooterStyle>(['thermal-bw', 'color']);
const VALID_FOOTER_FONT_SIZES = new Set<FooterFontSize>(['sm', 'md', 'lg']);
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

  return {
    meeshoMode,
    sortMode,
    skuStampEnabled:
      typeof candidate.skuStampEnabled === 'boolean'
        ? candidate.skuStampEnabled
        : DEFAULT_CROP_SETTINGS.skuStampEnabled,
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
