import { getAllLanguages } from '@/lib/stateLanguage';
import type { LanguageCode } from '@/types/label';

const DEFAULT_TIMEOUT_MS = 2500;
const GOOGLE_FONTS_CSS2_BASE = 'https://fonts.googleapis.com/css2';

function buildGoogleFontStylesheetUrl(family: string): string {
  const encodedFamily = encodeURIComponent(family).replace(/%20/g, '+');
  return `${GOOGLE_FONTS_CSS2_BASE}?family=${encodedFamily}:wght@400;600;700&display=swap`;
}

function safeLoadFontFace(fontSpec: string): Promise<void> {
  if (!document.fonts || typeof document.fonts.load !== 'function') {
    return Promise.resolve();
  }
  try {
    return Promise.resolve(document.fonts.load(fontSpec)).then(
      () => undefined,
      () => undefined
    );
  } catch {
    return Promise.resolve();
  }
}

/**
 * Dynamically injects Google Fonts CSS2 stylesheets for only the requested languages
 * and awaits font loading up to `timeoutMs` without throwing or hanging offline.
 */
export async function ensureLanguageFontsLoaded(
  languages: LanguageCode[],
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<void> {
  if (typeof document === 'undefined' || languages.length === 0) {
    return;
  }

  const languageToGoogleFamily = new Map<LanguageCode, string>(
    getAllLanguages().map((lang) => [lang.code, lang.googleFontFamily])
  );

  const requestedFamilies = new Set<string>();
  for (const code of languages) {
    const family = languageToGoogleFamily.get(code);
    if (family) {
      requestedFamilies.add(family);
    }
  }

  if (requestedFamilies.size === 0) {
    return;
  }

  const existingFamilies = new Set<string>();
  document.querySelectorAll('link[data-indic-font]').forEach((node) => {
    const attr = node.getAttribute('data-indic-font');
    if (attr) {
      existingFamilies.add(attr);
    }
  });

  if (document.head) {
    for (const family of requestedFamilies) {
      if (existingFamilies.has(family)) {
        continue;
      }
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.setAttribute('data-indic-font', family);
      link.href = buildGoogleFontStylesheetUrl(family);
      document.head.appendChild(link);
    }
  }

  if (!document.fonts || typeof document.fonts.load !== 'function') {
    return;
  }

  if (timeoutMs <= 0) {
    return;
  }

  const loadPromises: Promise<void>[] = [];
  for (const family of requestedFamilies) {
    loadPromises.push(safeLoadFontFace(`700 28px "${family}"`));
    loadPromises.push(safeLoadFontFace(`400 24px "${family}"`));
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<void>((resolve) => {
    timeoutId = setTimeout(resolve, timeoutMs);
  });

  try {
    await Promise.race([Promise.all(loadPromises).then(() => undefined), timeoutPromise]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}
