import { describe, it, expect } from 'vitest';
import {
  normalizeStateName,
  extractIndianStateFromAddress,
  resolveLanguageForState,
  pickRandomMessageIndex,
  formatRatingMessage,
  getAllLanguages,
} from '@/lib/stateLanguage';

describe('stateLanguage helpers', () => {
  it('extracts state from Meesho address with PIN and Flipkart IN-XX suffix', () => {
    expect(extractIndianStateFromAddress('rayamangalam, Tamil Nadu, 603105')).toBe('Tamil Nadu');
    expect(extractIndianStateFromAddress('KOLKATA - 700015, IN-WB')).toBe('West Bengal');
    expect(extractIndianStateFromAddress('parjang, Orissa, 759120')).toBe('Orissa');
    expect(extractIndianStateFromAddress('Place of Supply: jharkhand')).toBe('jharkhand');
    expect(extractIndianStateFromAddress('Unknown street 123456')).toBeNull();
  });

  it('handles longest-first state matching, word boundaries, and IN-XX variants', () => {
    expect(extractIndianStateFromAddress('Vijayawada, andhra pradesh 520001')).toBe('andhra pradesh');
    expect(extractIndianStateFromAddress('12 MG Road, Kanpur, 208001')).toBeNull();
    expect(extractIndianStateFromAddress('Goalpara Main Street, 123456')).toBeNull();
    expect(extractIndianStateFromAddress('Bhubaneswar, in-od 751001')).toBe('Odisha');
    expect(extractIndianStateFromAddress('Chennai - 600001, IN-TN')).toBe('Tamil Nadu');
    expect(extractIndianStateFromAddress('Place of Supply:   West Bengal  \nOrder: 123')).toBe('West Bengal');
  });

  it('normalizes state names consistently', () => {
    expect(normalizeStateName('  West   Bengal , ')).toBe('west bengal');
    expect(normalizeStateName('IN-WB')).toBe('in-wb');
  });

  it('resolves language codes including legacy spellings, overrides, and fallback', () => {
    expect(resolveLanguageForState('West Bengal')).toBe('bn');
    expect(resolveLanguageForState('Orissa')).toBe('or');
    expect(resolveLanguageForState('Tamil Nadu')).toBe('ta');
    expect(resolveLanguageForState(null)).toBe('en');
    expect(resolveLanguageForState('Tamil Nadu', 'auto')).toBe('ta');
    expect(resolveLanguageForState('Tamil Nadu', 'bn')).toBe('bn');
    expect(resolveLanguageForState('Atlantis')).toBe('en');
  });

  it('picks bounded random message index and substitutes platform name', () => {
    const idx = pickRandomMessageIndex('bn', () => 0.99);
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(pickRandomMessageIndex('en', () => 0)).toBe(0);
    expect(pickRandomMessageIndex('en', () => 1)).toBeGreaterThan(0);

    const formatted = formatRatingMessage('bn', idx, 'flipkart');
    expect(formatted.cta).toContain('Flipkart');
    expect(formatted.cta).not.toContain('{platform}');
    expect(formatted.fontFamily).toBe('Noto Sans Bengali');

    const meeshoFormatted = formatRatingMessage('hi', 999, 'meesho');
    expect(meeshoFormatted.cta).toContain('Meesho');
    expect(meeshoFormatted.cta).not.toContain('{platform}');

    const fallbackUnknown = formatRatingMessage('en', -1, 'unknown');
    expect(fallbackUnknown.cta).toContain('us');
    expect(fallbackUnknown.cta).not.toContain('{platform}');
  });

  it('lists all 12 supported languages with font metadata', () => {
    const langs = getAllLanguages();
    expect(langs).toHaveLength(12);
    expect(langs.map((l) => l.code)).toContain('en');
    expect(langs.map((l) => l.code)).toContain('bn');
    for (const lang of langs) {
      expect(lang.label.length).toBeGreaterThan(0);
      expect(lang.fontFamily.length).toBeGreaterThan(0);
      expect(lang.googleFontFamily.length).toBeGreaterThan(0);
    }
  });
});
