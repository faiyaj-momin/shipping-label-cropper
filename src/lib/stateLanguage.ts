import rawData from '@/data/stateMessages.json';
import type { LanguageCode, Platform, StateMessagesData } from '@/types/label';

const data = rawData as StateMessagesData;

const IN_CODE_TO_STATE_NAME: Record<string, string> = {
  'in-ap': 'Andhra Pradesh',
  'in-ar': 'Arunachal Pradesh',
  'in-as': 'Assam',
  'in-br': 'Bihar',
  'in-cg': 'Chhattisgarh',
  'in-ct': 'Chhattisgarh',
  'in-ga': 'Goa',
  'in-gj': 'Gujarat',
  'in-hr': 'Haryana',
  'in-hp': 'Himachal Pradesh',
  'in-jh': 'Jharkhand',
  'in-ka': 'Karnataka',
  'in-kl': 'Kerala',
  'in-mp': 'Madhya Pradesh',
  'in-mh': 'Maharashtra',
  'in-mn': 'Manipur',
  'in-ml': 'Meghalaya',
  'in-mz': 'Mizoram',
  'in-nl': 'Nagaland',
  'in-or': 'Odisha',
  'in-od': 'Odisha',
  'in-pb': 'Punjab',
  'in-rj': 'Rajasthan',
  'in-sk': 'Sikkim',
  'in-tn': 'Tamil Nadu',
  'in-tg': 'Telangana',
  'in-ts': 'Telangana',
  'in-tr': 'Tripura',
  'in-up': 'Uttar Pradesh',
  'in-uk': 'Uttarakhand',
  'in-ut': 'Uttarakhand',
  'in-wb': 'West Bengal',
  'in-an': 'Andaman and Nicobar Islands',
  'in-ch': 'Chandigarh',
  'in-dn': 'Dadra and Nagar Haveli and Daman and Diu',
  'in-dd': 'Dadra and Nagar Haveli and Daman and Diu',
  'in-dh': 'Dadra and Nagar Haveli and Daman and Diu',
  'in-dl': 'Delhi',
  'in-jk': 'Jammu and Kashmir',
  'in-la': 'Ladakh',
  'in-ld': 'Lakshadweep',
  'in-py': 'Puducherry',
};

const PLATFORM_LABELS: Record<Platform, string> = {
  meesho: 'Meesho',
  flipkart: 'Flipkart',
  unknown: 'us',
};

const IN_CODE_REGEX = /\bIN-([A-Z]{2})\b/i;
const PLACE_OF_SUPPLY_REGEX = /Place of Supply:\s*([A-Za-z &.-]+)/i;

const SORTED_STATE_MATCHERS: RegExp[] = Object.keys(data.stateToLanguage)
  .filter((key) => key.length > 2 && !key.startsWith('in-'))
  .sort((a, b) => b.length - a.length)
  .map((key) => {
    const pattern = key
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\s+/g, '\\s+');
    return new RegExp(`\\b${pattern}\\b`, 'i');
  });

/**
 * Normalizes a state or territory name for lookup in `stateToLanguage`.
 */
export function normalizeStateName(raw: string): string {
  return raw
    .trim()
    .replace(/^[,.;:\s]+|[,.;:\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/**
 * Extracts an Indian state or union territory name from an address or label text.
 * Checks ISO `IN-XX` codes first, then `Place of Supply:` clauses, then longest known state/UT names.
 */
export function extractIndianStateFromAddress(text: string): string | null {
  if (!text) return null;

  const inMatch = text.match(IN_CODE_REGEX);
  if (inMatch) {
    const codeKey = `in-${inMatch[1].toLowerCase()}`;
    const canonical = IN_CODE_TO_STATE_NAME[codeKey];
    if (canonical) {
      return canonical;
    }
  }

  const placeMatch = text.match(PLACE_OF_SUPPLY_REGEX);
  if (placeMatch) {
    const candidate = placeMatch[1].trim().replace(/[-.\s]+$/, '');
    if (candidate && data.stateToLanguage[normalizeStateName(candidate)]) {
      return candidate;
    }
  }

  for (const regex of SORTED_STATE_MATCHERS) {
    const match = text.match(regex);
    if (match) {
      return match[0].replace(/\s+/g, ' ').trim();
    }
  }

  return null;
}

/**
 * Resolves the target LanguageCode for a given state or an explicit language override.
 */
export function resolveLanguageForState(
  state: string | null,
  forcedLang?: LanguageCode | 'auto'
): LanguageCode {
  if (forcedLang && forcedLang !== 'auto') {
    return forcedLang;
  }
  if (!state) {
    return 'en';
  }
  return data.stateToLanguage[normalizeStateName(state)] ?? 'en';
}

/**
 * Picks a valid message index in the language pack using the provided RNG (defaults to Math.random).
 */
export function pickRandomMessageIndex(
  lang: LanguageCode,
  rng: () => number = Math.random
): number {
  const pack = data.languages[lang] ?? data.languages.en;
  const len = pack.messages.length;
  if (len === 0) return 0;

  const value = rng();
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(Math.floor(value * len), len - 1);
}

/**
 * Formats a localized rating CTA and metadata for the given language, message index, and platform.
 */
export function formatRatingMessage(
  lang: LanguageCode,
  index: number,
  platform: Platform
): {
  thankYouTitle: string;
  cta: string;
  closingLine: string;
  fontFamily: string;
  googleFontFamily: string;
} {
  const pack = data.languages[lang] ?? data.languages.en;
  const len = pack.messages.length;
  const safeIndex = len > 0 ? ((Math.trunc(index) % len) + len) % len : 0;
  const template = pack.messages[safeIndex] ?? '';
  const platformLabel = PLATFORM_LABELS[platform] ?? 'us';

  return {
    thankYouTitle: pack.thankYouTitle,
    cta: template.replaceAll('{platform}', platformLabel),
    closingLine: pack.closingLine,
    fontFamily: pack.fontFamily,
    googleFontFamily: pack.googleFontFamily,
  };
}

/**
 * Returns all supported language packs with their display labels and font metadata.
 */
export function getAllLanguages(): Array<{
  code: LanguageCode;
  label: string;
  fontFamily: string;
  googleFontFamily: string;
}> {
  return (Object.entries(data.languages) as Array<[LanguageCode, StateMessagesData['languages'][LanguageCode]]>).map(
    ([code, pack]) => ({
      code,
      label: pack.label,
      fontFamily: pack.fontFamily,
      googleFontFamily: pack.googleFontFamily,
    })
  );
}
