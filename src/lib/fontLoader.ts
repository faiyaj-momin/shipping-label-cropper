import { formatRatingMessage, getAllLanguages } from '@/lib/stateLanguage';
import type { LanguageCode } from '@/types/label';

const DEFAULT_TIMEOUT_MS = 2500;
const GOOGLE_FONTS_CSS2_BASE = 'https://fonts.googleapis.com/css2';
const FONT_STATE_ATTR = 'data-indic-font-state';

type StylesheetOutcome = 'loaded' | 'error';

const stylesheetLoadPromises = new WeakMap<Element, Promise<StylesheetOutcome>>();

function buildGoogleFontStylesheetUrl(family: string): string {
  const encodedFamily = encodeURIComponent(family).replace(/%20/g, '+');
  return `${GOOGLE_FONTS_CSS2_BASE}?family=${encodedFamily}:wght@400;600;700&display=swap`;
}

function getOrTrackStylesheetLoad(link: Element): Promise<StylesheetOutcome> {
  const recordedState = link.getAttribute(FONT_STATE_ATTR);
  if (recordedState === 'loaded' || recordedState === 'error') {
    return Promise.resolve(recordedState);
  }

  if ((link as HTMLLinkElement).sheet) {
    link.setAttribute(FONT_STATE_ATTR, 'loaded');
    return Promise.resolve('loaded');
  }

  const existing = stylesheetLoadPromises.get(link);
  if (existing) {
    return existing;
  }

  const promise = new Promise<StylesheetOutcome>((resolve) => {
    const cleanup = () => {
      link.removeEventListener('load', onLoad);
      link.removeEventListener('error', onError);
    };
    const onLoad = () => {
      cleanup();
      link.setAttribute(FONT_STATE_ATTR, 'loaded');
      resolve('loaded');
    };
    const onError = () => {
      cleanup();
      link.setAttribute(FONT_STATE_ATTR, 'error');
      resolve('error');
    };

    link.addEventListener('load', onLoad);
    link.addEventListener('error', onError);
  });

  stylesheetLoadPromises.set(link, promise);
  return promise;
}

function safeLoadFontFace(fontSpec: string, sampleText: string): Promise<void> {
  if (!document.fonts || typeof document.fonts.load !== 'function') {
    return Promise.resolve();
  }
  try {
    return Promise.resolve(document.fonts.load(fontSpec, sampleText)).then(
      () => undefined,
      () => undefined
    );
  } catch {
    return Promise.resolve();
  }
}

function buildFamilySampleText(codes: LanguageCode[]): string {
  const seen = new Set<string>();
  const samples: string[] = [];
  for (const code of codes) {
    const title = formatRatingMessage(code, 0, 'meesho').thankYouTitle;
    if (title && !seen.has(title)) {
      seen.add(title);
      samples.push(title);
    }
  }
  return samples.join(' ');
}

/**
 * Dynamically injects Google Fonts CSS2 stylesheets for only the requested languages,
 * waits for each stylesheet to parse, then preloads weights 700 and 600 with script-specific
 * sample text (plus `document.fonts.ready`) under a single shared `timeoutMs` deadline.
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

  const familyToLanguages = new Map<string, LanguageCode[]>();
  for (const code of languages) {
    const family = languageToGoogleFamily.get(code);
    if (!family) {
      continue;
    }
    const existingCodes = familyToLanguages.get(family);
    if (existingCodes) {
      if (!existingCodes.includes(code)) {
        existingCodes.push(code);
      }
    } else {
      familyToLanguages.set(family, [code]);
    }
  }

  if (familyToLanguages.size === 0) {
    return;
  }

  const existingLinks = new Map<string, Element>();
  document.querySelectorAll('link[data-indic-font]').forEach((node) => {
    const attr = node.getAttribute('data-indic-font');
    if (attr) {
      existingLinks.set(attr, node);
    }
  });

  const familyLinks = new Map<string, Element>();
  for (const family of familyToLanguages.keys()) {
    const existingLink = existingLinks.get(family);
    if (existingLink) {
      familyLinks.set(family, existingLink);
      // Ensure listener is attached before returning if the stylesheet is still pending
      getOrTrackStylesheetLoad(existingLink);
      continue;
    }

    if (!document.head) {
      continue;
    }

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.setAttribute('data-indic-font', family);
    link.href = buildGoogleFontStylesheetUrl(family);
    // Attach load/error listeners before appending so fast cached loads are never missed
    getOrTrackStylesheetLoad(link);
    document.head.appendChild(link);
    familyLinks.set(family, link);
  }

  if (timeoutMs <= 0 || !document.fonts || typeof document.fonts.load !== 'function') {
    return;
  }

  let timedOut = false;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<void>((resolve) => {
    timeoutId = setTimeout(() => {
      timedOut = true;
      resolve();
    }, timeoutMs);
  });

  const loadAllFonts = async (): Promise<void> => {
    const familyTasks: Promise<void>[] = [];

    for (const [family, codes] of familyToLanguages.entries()) {
      const link = familyLinks.get(family);
      if (!link) {
        continue;
      }

      const sampleText = buildFamilySampleText(codes);
      familyTasks.push(
        (async () => {
          const outcome = await getOrTrackStylesheetLoad(link);
          if (timedOut || outcome !== 'loaded') {
            return;
          }
          await Promise.all([
            safeLoadFontFace(`700 28px "${family}"`, sampleText),
            safeLoadFontFace(`600 24px "${family}"`, sampleText),
          ]);
        })()
      );
    }

    await Promise.all(familyTasks);

    if (
      !timedOut &&
      document.fonts?.ready &&
      typeof document.fonts.ready.then === 'function'
    ) {
      await Promise.resolve(document.fonts.ready).then(
        () => undefined,
        () => undefined
      );
    }
  };

  try {
    await Promise.race([loadAllFonts(), timeoutPromise]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}
