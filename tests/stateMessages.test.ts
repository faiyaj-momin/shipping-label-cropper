import { describe, it, expect } from 'vitest';
import data from '@/data/stateMessages.json';

const REQUIRED_LANGS = ['en', 'bn', 'hi', 'ta', 'te', 'mr', 'or', 'gu', 'kn', 'ml', 'pa', 'as'] as const;

const REQUIRED_STATE_KEYS = [
  // 28 Indian states
  'andhra pradesh',
  'arunachal pradesh',
  'assam',
  'bihar',
  'chhattisgarh',
  'goa',
  'gujarat',
  'haryana',
  'himachal pradesh',
  'jharkhand',
  'karnataka',
  'kerala',
  'madhya pradesh',
  'maharashtra',
  'manipur',
  'meghalaya',
  'mizoram',
  'nagaland',
  'odisha',
  'punjab',
  'rajasthan',
  'sikkim',
  'tamil nadu',
  'telangana',
  'tripura',
  'uttar pradesh',
  'uttarakhand',
  'west bengal',
  // 8 Union Territories
  'andaman and nicobar islands',
  'chandigarh',
  'dadra and nagar haveli and daman and diu',
  'delhi',
  'jammu and kashmir',
  'ladakh',
  'lakshadweep',
  'puducherry',
  // Unambiguous 2-letter codes
  'wb', 'tn', 'mh', 'or', 'od', 'ap', 'tg', 'ts', 'ka', 'kl', 'gj', 'pb', 'as',
  'up', 'rj', 'hr', 'dl', 'mp', 'br', 'jh', 'uk', 'cg', 'hp',
  // Legacy spellings & city aliases
  'orissa', 'pondicherry', 'uttaranchal', 'bangalore', 'madras', 'bombay', 'calcutta', 'mysore',
  // Representative ISO IN-XX codes
  'in-wb', 'in-tn', 'in-mh', 'in-or', 'in-od', 'in-ap', 'in-tg', 'in-ts',
  'in-ka', 'in-kl', 'in-gj', 'in-pb', 'in-as', 'in-up', 'in-rj', 'in-hr',
  'in-dl', 'in-mp', 'in-br', 'in-jh', 'in-uk', 'in-cg', 'in-hp', 'in-ga',
  'in-jk', 'in-la', 'in-ch', 'in-py', 'in-an', 'in-ld', 'in-dn', 'in-dd',
  'in-dh', 'in-tr', 'in-ar', 'in-mn', 'in-ml', 'in-mz', 'in-nl', 'in-sk',
  'in-ut', 'in-ct',
];

describe('stateMessages.json schema', () => {
  it('contains all 12 required languages with metadata and 12 to 15 unique {platform} messages each', () => {
    const languages = data.languages as Record<string, {
      label: string;
      fontFamily: string;
      googleFontFamily: string;
      thankYouTitle: string;
      closingLine: string;
      messages: string[];
    }>;

    expect(Object.keys(languages).sort()).toEqual([...REQUIRED_LANGS].sort());

    for (const lang of REQUIRED_LANGS) {
      const pack = languages[lang];
      expect(pack).toBeDefined();
      expect(pack.label.trim().length).toBeGreaterThan(0);
      expect(pack.fontFamily.trim().length).toBeGreaterThan(0);
      expect(pack.googleFontFamily.trim().length).toBeGreaterThan(0);
      expect(pack.thankYouTitle.trim().length).toBeGreaterThan(0);
      expect(pack.closingLine.trim().length).toBeGreaterThan(0);
      expect(pack.messages.length).toBeGreaterThanOrEqual(12);
      expect(pack.messages.length).toBeLessThanOrEqual(15);

      const unique = new Set(pack.messages);
      expect(unique.size).toBe(pack.messages.length);
      for (const msg of pack.messages) {
        expect(msg.trim().length).toBeGreaterThan(0);
        expect(msg).toContain('{platform}');
      }
    }
  });

  it('maps every state key to a defined language code using lowercase keys', () => {
    const stateMap = data.stateToLanguage as Record<string, string>;
    for (const [state, lang] of Object.entries(stateMap)) {
      expect(state).toBe(state.toLowerCase());
      expect(Object.keys(data.languages)).toContain(lang);
    }

    for (const key of REQUIRED_STATE_KEYS) {
      expect(stateMap[key]).toBeDefined();
    }
  });
});
