# Meesho & Flipkart Thermal Label Cropper Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 100% client-side Next.js static web app (`output: 'export'`) that crops Meesho and Flipkart A4 shipping PDFs to 4×6 inch thermal format, prioritizes Multi-SKU orders (by descending Qty) followed by SKU ID sorting, stamps the SKU at the bottom-left, and appends a toggleable Shop Name + Indian state-language rating footer picked randomly from a JSON pool.

**Architecture:** Browser-native hybrid PDF pipeline: `pdfjs-dist` (local static worker) extracts text coordinates, SKUs, quantities, platform type, and customer Indian state per A4 page; `pdf-lib` embeds cropped source pages as native vectors onto `288 × 432 pt` (`4×6 in`) pages so barcodes remain razor-sharp; an offscreen 300 DPI HTML5 Canvas with on-demand Google Fonts (`Noto Sans` regional families) renders Indic-shaped thermal footers stamped beneath the label alongside a vector bottom-left SKU stamp.

**Tech Stack:** Next.js (App Router, `output: 'export'`), React, TypeScript, Tailwind CSS, `pdfjs-dist`, `pdf-lib`, `lucide-react`, Vitest + Testing Library, `pnpm`.

**Spec:** `docs/superpowers/specs/2026-12-30-label-cropper-design.md`

## Global Constraints

- **Static Export:** `next.config.ts` MUST set `output: 'export'` and `images: { unoptimized: true }`; zero server APIs or databases.
- **Package Manager:** Use `pnpm` (`C:\Users\ansar\AppData\Local\pnpm\bin\pnpm.cmd` on this Windows host because `C:\Program Files\nodejs\pnpm` is an outdated corepack shim); package install/add commands require `BypassSandbox: true`.
- **Output Page Dimensions:** `4×6 inch` = exact `[288, 432]` PDF points, `6 pt` outer safe margin (`276 pt` printable width), bottom-left SKU stamp at `x = 14 pt` (`~18–20 px` screen margin).
- **Vector Barcodes:** Cropped shipping labels MUST be embedded via `pdf-lib` `embedPage` (never rasterize the shipping label).
- **Indic Script Shaping:** Footer text MUST render via HTML5 Canvas (`document.fonts.load` + Google Fonts `Noto Sans` family) — never draw Indic strings with `pdf-lib` font text methods.
- **Shop Name Validation:** When the Shop Name / Rating footer toggle is ON and Shop Name is blank/whitespace, show an inline validation error and block export; never stamp a hardcoded placeholder name.
- **Sorting Priority:** Multi-SKU orders (`> 1` distinct SKUs) ALWAYS appear first, sorted by total `Qty` descending, followed by single-SKU orders sorted by SKU ID (`A → Z` default, `Z → A` optional, or `Original` mode).
- **Privacy:** Zero external upload of PDFs; real customer PDFs from Drive stay local and MUST NOT be committed to git (tests use synthetic anonymized fixtures).

## Review Focus

- **Meesho Intra-State CGST+SGST Invoice Height Variation:** Intra-state orders render 2 tax rows (`SGST` + `CGST`) and multi-line descriptions that push the `"includes discounts for your city"` disclaimer lower than IGST orders; hardcoded crop heights clip the bottom total (pinned in Task 4).
- **Multi-SKU Orders With Mixed Quantities:** An order with 2+ distinct SKUs (`BS_PURPLE_ ×2` + `BS_BEIGE_1 ×1`) must be flagged `isMultiSku: true`, grouped before single-SKU orders, sorted by `totalQty = 3` descending, and reflected accurately in piece counts (pinned in Task 4 & Task 5).
- **Flipkart `IN-<CODE>` Suffix & Legacy State Spellings:** Addresses like `KOLKATA - 700015, IN-WB`, `Orissa`, `Pondicherry`, or missing state tokens must resolve cleanly to the right language or `en` fallback without throwing (pinned in Task 3 & Task 4).
- **Offline / Slow Indic Font Loading:** Calling `document.fonts.load` when offline or when Google Fonts stalls must resolve cleanly via timeout + OS font fallback rather than hanging PDF export (pinned in Task 6).
- **Blank/Whitespace Shop Name & Long Multi-SKU Stamp Overflow:** Whitespace-only Shop Names must block export when footer is ON, succeed when footer is OFF, and long multi-SKU bottom-left stamps must truncate cleanly within `276 pt` (pinned in Task 5 & Task 7).

---

## File Structure

- `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `scripts/copy-pdf-worker.mjs` — Next.js static export config, Vitest test runner, and `pdfjs-dist` worker copier to `public/`.
- `src/types/label.ts` — Shared TypeScript types for parsed labels, SKUs, crop boxes, settings, and state messages.
- `src/data/stateMessages.json` — Mapping of all 28 Indian states, 8 UTs, ISO `IN-XX` codes, and legacy spellings to 12 languages, each with 12–15 distinct `{platform}` messages.
- `src/lib/stateLanguage.ts` — Address state extraction, normalization, language lookup, random message indexing, and `{platform}` formatting.
- `src/lib/pdfParser.ts` — Pure geometric analyzer (`analyzePageGeometry`) + `pdfjs-dist` page text/bounds loader (`parsePdfFile`).
- `src/lib/labelSort.ts` — Multi-SKU-first + Qty-descending + SKU ID sorter, SKU summary aggregator, bottom-left stamp formatter, and settings validator.
- `src/lib/fontLoader.ts` — On-demand Google Fonts loader for 11+ regional Noto Sans scripts with timeout safety.
- `src/lib/footerCanvas.ts` — 300 DPI HTML5 Canvas renderer for Thermal B&W and Color Shop Name + 5-star rating footers.
- `src/lib/pdfComposer.ts` — `4×6"` (`288 × 432 pt`) vector `pdf-lib` composer combining cropped label, Canvas footer PNG, and bottom-left SKU stamp.
- `src/hooks/useCropperSettings.ts` — `localStorage`-backed settings hook with validation.
- `src/components/Dropzone.tsx`, `src/components/SettingsPanel.tsx`, `src/components/SkuSummaryBar.tsx`, `src/components/LabelPreviewGrid.tsx`, `src/components/LabelCropperWorkspace.tsx` — Interactive client UI.
- `src/lib/seo.ts`, `src/components/SeoContentSection.tsx`, `src/app/page.tsx`, `src/app/meesho-label-cropper/page.tsx`, `src/app/flipkart-label-cropper/page.tsx`, `src/app/thermal-4x6-guide/page.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts` — Multi-page static SEO routes and structured data.

---

### Task 1: Project Scaffolding, Static Export Config & Vitest Setup

**Files:**
- Create: `package.json`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `scripts/copy-pdf-worker.mjs`
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`
- Create: `src/app/page.tsx` (initial placeholder for build smoke check)
- Create: `.gitignore`
- Test: `tests/smoke.test.ts`

**Interfaces:**
- Produces: runnable `pnpm test`, `pnpm build` producing `out/index.html` and `public/pdf.worker.min.mjs`.

- [ ] **Step 1: Initialize git and `.gitignore`**

Run: `git init` and write `.gitignore` ignoring `node_modules/`, `.next/`, `out/`, `public/pdf.worker.min.mjs`, `.env*`, and `*.tsbuildinfo`.

- [ ] **Step 2: Create `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, and `scripts/copy-pdf-worker.mjs`**

Configure `next.config.ts` with `output: 'export'` and `images: { unoptimized: true }`. Configure `scripts/copy-pdf-worker.mjs` to copy `node_modules/pdfjs-dist/build/pdf.worker.min.mjs` to `public/pdf.worker.min.mjs`, wired to `postinstall` and `prebuild` in `package.json`. Include dependencies: `next`, `react`, `react-dom`, `pdf-lib`, `pdfjs-dist`, `lucide-react`; devDependencies: `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `@tailwindcss/postcss`, `tailwindcss`, `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`.

- [ ] **Step 3: Install packages with `pnpm` (outside sandbox) and write `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" install` (`BypassSandbox: true`). Create minimal Tailwind v4 CSS + App Router root layout and placeholder page.

- [ ] **Step 4: Write `tests/smoke.test.ts` and run test + static build**

```ts
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

describe('project setup', () => {
  it('copies pdfjs worker to public directory', () => {
    expect(existsSync(resolve(process.cwd(), 'public/pdf.worker.min.mjs'))).toBe(true);
  });
});
```

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" test` and `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" build`.
Expected: Test passes and `out/index.html` exists.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js static export app with pnpm and vitest"
```

---

### Task 2: Shared Types & `stateMessages.json` (12 Languages × 12–15 Messages Each)

**Files:**
- Create: `src/types/label.ts`
- Create: `src/data/stateMessages.json`
- Test: `tests/stateMessages.test.ts`

**Interfaces:**
- Produces in `src/types/label.ts`: `Platform`, `LanguageCode`, `SkuLineItem`, `CropBox`, `TextItemBox`, `ParsedLabelPage`, `MeeshoCropMode`, `SortMode`, `FooterStyle`, `CropSettings`, `LanguagePack`, `StateMessagesData`.

- [ ] **Step 1: Write the failing test in `tests/stateMessages.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import data from '@/data/stateMessages.json';

const REQUIRED_LANGS = ['en', 'bn', 'hi', 'ta', 'te', 'mr', 'or', 'gu', 'kn', 'ml', 'pa', 'as'];

describe('stateMessages.json schema', () => {
  it('contains all 12 required languages with 10 to 20 unique {platform} messages each', () => {
    for (const lang of REQUIRED_LANGS) {
      const pack = (data.languages as Record<string, any>)[lang];
      expect(pack).toBeDefined();
      expect(pack.thankYouTitle.trim().length).toBeGreaterThan(0);
      expect(pack.closingLine.trim().length).toBeGreaterThan(0);
      expect(pack.messages.length).toBeGreaterThanOrEqual(10);
      expect(pack.messages.length).toBeLessThanOrEqual(20);
      const unique = new Set(pack.messages);
      expect(unique.size).toBe(pack.messages.length);
      for (const msg of pack.messages) {
        expect(msg).toContain('{platform}');
      }
    }
  });

  it('maps every state key to a defined language code', () => {
    for (const [state, lang] of Object.entries(data.stateToLanguage)) {
      expect(state).toBe(state.toLowerCase());
      expect(Object.keys(data.languages)).toContain(lang);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/stateMessages.test.ts`
Expected: FAIL because `src/data/stateMessages.json` does not exist yet.

- [ ] **Step 3: Implement `src/types/label.ts` and `src/data/stateMessages.json`**

Define all shared interfaces in `src/types/label.ts`. Populate `src/data/stateMessages.json` with lowercase keys for all 28 Indian states, 8 UTs, `in-XX` ISO codes, and legacy spellings (`orissa` → `or`, `pondicherry` → `ta`, `uttaranchal` → `hi`), and write **12–15 distinct, natural, polite rating messages** per language (`en`, `bn`, `hi`, `ta`, `te`, `mr`, `or`, `gu`, `kn`, `ml`, `pa`, `as`), each containing `{platform}`.

- [ ] **Step 4: Run test to verify it passes**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/stateMessages.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/types/label.ts src/data/stateMessages.json tests/stateMessages.test.ts
git commit -m "feat: add label types and 12-language Indian state rating message dataset"
```

---

### Task 3: State Extraction, Language Resolution & Random Message Picker

**Files:**
- Create: `src/lib/stateLanguage.ts`
- Test: `tests/stateLanguage.test.ts`

**Interfaces:**
- Consumes: `src/types/label.ts`, `src/data/stateMessages.json`.
- Produces:
  - `normalizeStateName(raw: string): string`
  - `extractIndianStateFromAddress(text: string): string | null`
  - `resolveLanguageForState(state: string | null, forcedLang?: LanguageCode | 'auto'): LanguageCode`
  - `pickRandomMessageIndex(lang: LanguageCode, rng?: () => number): number`
  - `formatRatingMessage(lang: LanguageCode, index: number, platform: Platform): { thankYouTitle: string; cta: string; closingLine: string; fontFamily: string; googleFontFamily: string }`
  - `getAllLanguages(): Array<{ code: LanguageCode; label: string; fontFamily: string; googleFontFamily: string }>`

- [ ] **Step 1: Write the failing tests in `tests/stateLanguage.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import {
  extractIndianStateFromAddress,
  resolveLanguageForState,
  pickRandomMessageIndex,
  formatRatingMessage,
} from '@/lib/stateLanguage';

describe('stateLanguage helpers', () => {
  it('extracts state from Meesho address with PIN and Flipkart IN-XX suffix', () => {
    expect(extractIndianStateFromAddress('rayamangalam, Tamil Nadu, 603105')).toBe('Tamil Nadu');
    expect(extractIndianStateFromAddress('KOLKATA - 700015, IN-WB')).toBe('West Bengal');
    expect(extractIndianStateFromAddress('parjang, Orissa, 759120')).toBe('Orissa');
    expect(extractIndianStateFromAddress('Place of Supply: jharkhand')).toBe('jharkhand');
    expect(extractIndianStateFromAddress('Unknown street 123456')).toBeNull();
  });

  it('resolves language codes including legacy spellings, overrides, and fallback', () => {
    expect(resolveLanguageForState('West Bengal')).toBe('bn');
    expect(resolveLanguageForState('Orissa')).toBe('or');
    expect(resolveLanguageForState('Tamil Nadu')).toBe('ta');
    expect(resolveLanguageForState(null)).toBe('en');
    expect(resolveLanguageForState('Tamil Nadu', 'bn')).toBe('bn');
  });

  it('picks bounded random message index and substitutes platform name', () => {
    const idx = pickRandomMessageIndex('bn', () => 0.99);
    expect(idx).toBeGreaterThanOrEqual(0);
    const formatted = formatRatingMessage('bn', idx, 'flipkart');
    expect(formatted.cta).toContain('Flipkart');
    expect(formatted.cta).not.toContain('{platform}');
    const fallbackUnknown = formatRatingMessage('en', 0, 'unknown');
    expect(fallbackUnknown.cta).toContain('us');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/stateLanguage.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/lib/stateLanguage.ts`**

Match `IN-<CODE>` tokens first against `stateToLanguage`, then match known full state names (longest match first so `andhra pradesh` / `west bengal` win cleanly over substrings) anywhere in the address string, and substitute `{platform}` with `'Meesho'`, `'Flipkart'`, or `'us'` when `'unknown'`.

- [ ] **Step 4: Run test to verify it passes**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/stateLanguage.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/stateLanguage.ts tests/stateLanguage.test.ts
git commit -m "feat: add Indian state extraction and language message resolver"
```

---

### Task 4: PDF Geometry Analyzer, Platform Detection & Extraction (`pdfjs-dist`)

**Files:**
- Create: `src/lib/pdfParser.ts`
- Test: `tests/pdfParser.test.ts`

**Interfaces:**
- Consumes: `src/types/label.ts`, `src/lib/stateLanguage.ts` (`extractIndianStateFromAddress`, `resolveLanguageForState`).
- Produces:
  - `detectPlatform(items: TextItemBox[]): Platform`
  - `analyzePageGeometry(items: TextItemBox[], pageWidth: number, pageHeight: number, meeshoMode: MeeshoCropMode): Omit<ParsedLabelPage, 'id' | 'fileId' | 'fileName' | 'pageIndex' | 'messageIndex' | 'language'> & { state: string | null }`
  - `parsePdfFile(buffer: ArrayBuffer, fileName: string, fileId: string, meeshoMode: MeeshoCropMode): Promise<ParsedLabelPage[]>`

- [ ] **Step 1: Write the failing tests in `tests/pdfParser.test.ts`**

Include synthetic `TextItemBox[]` fixtures matching exact A4 (`595 × 842 pt`) coordinates observed in the Drive samples:
1. Meesho IGST order (`BS_PURPLE_`, `Qty 1`, `Tamil Nadu, 603105`) in `label-invoice` mode AND `label-only` mode (assert `label-only` `cropBox.y` stops above `TAX INVOICE`, keeping `Product Details` inside).
2. Meesho Intra-State CGST+SGST tall order (`BS_BEIGE_1`, 2 tax lines pushing `"includes discounts for your city"` down to `y = 215` vs `245`) — assert `cropBox.y` dynamically extends below the disclaimer text without clipping!
3. Meesho Multi-SKU order (2 SKU rows: `BS_PURPLE_` qty `2` and `DC_COM2_7FT_PINK_m` qty `1`) — assert `isMultiSku === true`, `skus.length === 2`, `totalQty === 3`.
4. Flipkart order (`Ordered through`, `E-Kart Logistics`, `KOLKATA - 700015, IN-WB`, `1 | BS1_BEIGE | VISTARA TEXTILE... | 1`, `Not for resale. Printed at...`) — assert `platform === 'flipkart'`, `cropBox` bounds centered Shipping Label (`x > 160`, `x + width < 440`, `y > 430` excluding bottom invoice), `state === 'West Bengal'`, `skus[0].sku === 'BS1_BEIGE'`.
5. Unrecognized page text — assert `platform === 'unknown'` and full-page fallback `cropBox`.

- [ ] **Step 2: Run test to verify it fails**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/pdfParser.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/lib/pdfParser.ts`**

- `analyzePageGeometry` stays pure (no DOM/Worker needed) for fast deterministic testing.
- `parsePdfFile` dynamically imports `pdfjs-dist`, sets `GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'`, extracts `getTextContent()` items transforming `item.transform` (`x = transform[4]`, `y = transform[5]`) and `viewport` width/height, then delegates each page to `analyzePageGeometry` + assigns initial `language` and random `messageIndex`.

- [ ] **Step 4: Run test to verify it passes**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/pdfParser.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pdfParser.ts tests/pdfParser.test.ts
git commit -m "feat: add Meesho and Flipkart PDF parser and dynamic crop bounds detector"
```

---

### Task 5: Sorting Engine, SKU Summary & Settings Validation

**Files:**
- Create: `src/lib/labelSort.ts`
- Test: `tests/labelSort.test.ts`

**Interfaces:**
- Consumes: `src/types/label.ts`.
- Produces:
  - `sortParsedLabels(labels: ParsedLabelPage[], mode: SortMode): ParsedLabelPage[]`
  - `summarizeSkus(labels: ParsedLabelPage[]): Array<{ key: string; labelCount: number; totalQty: number; isMultiSku: boolean }>`
  - `formatBottomLeftSkuStamp(label: ParsedLabelPage, maxChars?: number): string`
  - `validateCropSettings(settings: CropSettings): { valid: boolean; shopNameError?: string }`

- [ ] **Step 1: Write the failing tests in `tests/labelSort.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import {
  sortParsedLabels,
  summarizeSkus,
  formatBottomLeftSkuStamp,
  validateCropSettings,
} from '@/lib/labelSort';
import type { ParsedLabelPage, CropSettings } from '@/types/label';

// Assert:
// 1. Multi-SKU orders always precede single-SKU orders, sorted by totalQty descending (e.g. qty 5 before qty 2)
// 2. Single-SKU orders sort naturally by SKU A->Z (SKU_2 before SKU_10) or Z->A, tie-broken by totalQty descending
// 3. Unrecognized ('unknown') pages stay after sorted orders
// 4. summarizeSkus reports both labelCount and totalQty per bucket
// 5. formatBottomLeftSkuStamp stays <= maxChars (default 58) even for 6 long SKUs
// 6. validateCropSettings returns valid:false with shopNameError when footerEnabled=true & shopName='   ', valid:true when footerEnabled=false
```

- [ ] **Step 2: Run test to verify it fails**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/labelSort.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/lib/labelSort.ts`**

Use `Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })` for natural SKU ordering, enforce Multi-SKU first sorted by `totalQty` descending, and guard Shop Name validation strictly when `settings.footerEnabled === true`.

- [ ] **Step 4: Run test to verify it passes**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/labelSort.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/labelSort.ts tests/labelSort.test.ts
git commit -m "feat: add Multi-SKU priority sorting, SKU summary, stamp formatter, and validation"
```

---

### Task 6: On-Demand Google Fonts Loader & 300 DPI Footer Canvas Renderer

**Files:**
- Create: `src/lib/fontLoader.ts`
- Create: `src/lib/footerCanvas.ts`
- Test: `tests/footerCanvas.test.ts`

**Interfaces:**
- Consumes: `src/types/label.ts`, `src/lib/stateLanguage.ts` (`formatRatingMessage`, `getAllLanguages`).
- Produces:
  - `ensureLanguageFontsLoaded(languages: LanguageCode[], timeoutMs?: number): Promise<void>`
  - `wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[]`
  - `renderFooterCanvasPng(options: { shopName: string; rating: number; showRating: boolean; style: FooterStyle; language: LanguageCode; messageIndex: number; platform: Platform }): Promise<{ pngBytes: Uint8Array; widthPx: number; heightPx: number }>`

- [ ] **Step 1: Write the failing tests in `tests/footerCanvas.test.ts`**

Test:
1. `ensureLanguageFontsLoaded(['bn', 'ta', 'bn'])` injects deduplicated Google Fonts stylesheet links for `Noto Sans Bengali` & `Noto Sans Tamil` only (not unused fonts), awaits `document.fonts.load`, and resolves cleanly if `document.fonts.load` rejects or exceeds `timeoutMs` (e.g. `20 ms` in test — simulates offline/slow CDN).
2. `wrapCanvasText` splits long Indic/English CTAs to stay within `maxWidth`.
3. `renderFooterCanvasPng` draws onto a `1150 × 336` Canvas and returns PNG bytes (`Uint8Array` starting with PNG magic header `\x89PNG` when Canvas `toBlob` is available/mocked), using pure black/white palette in `'thermal-bw'` mode and warm pill/gold stars in `'color'` mode.

- [ ] **Step 2: Run test to verify it fails**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/footerCanvas.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/lib/fontLoader.ts` and `src/lib/footerCanvas.ts`**

- `fontLoader.ts`: map each `LanguageCode` to its Google Fonts CSS2 URL (`https://fonts.googleapis.com/css2?family=Noto+Sans+...:wght@400;600;700&display=swap`), inject `<link rel="stylesheet" data-indic-font="...">` once per family, and wrap `document.fonts.load(...)` in `Promise.race` with `timeoutMs = 2500` so offline users never hang.
- `footerCanvas.ts`: draw twin-leaf botanical vector path, flanking horizontal lines + uppercase `shopName`, black ribbon with white text (`thermal-bw`) or rounded beige pill with accent rays (`color`), wrapped `cta`, proportional 5-star vector paths + `rating.toFixed(1) / 5` (when `showRating`), and `closingLine` flanked by rules — matching `Example expected output BN.png` & `example expected output.png`.

- [ ] **Step 4: Run test to verify it passes**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/footerCanvas.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/fontLoader.ts src/lib/footerCanvas.ts tests/footerCanvas.test.ts
git commit -m "feat: add on-demand Google Fonts Indic loader and 300 DPI footer Canvas renderer"
```

---

### Task 7: `4×6"` Vector PDF Composer (`pdf-lib`)

**Files:**
- Create: `src/lib/pdfComposer.ts`
- Test: `tests/pdfComposer.test.ts`

**Interfaces:**
- Consumes: `src/types/label.ts`, `src/lib/labelSort.ts` (`formatBottomLeftSkuStamp`, `validateCropSettings`), `src/lib/stateLanguage.ts`, `src/lib/footerCanvas.ts`.
- Produces:
  - `PAGE_WIDTH_PT = 288`, `PAGE_HEIGHT_PT = 432`
  - `computeLabelPlacement(cropBox: CropBox, hasFooter: boolean, footerAspectRatio?: number): { labelRect: { x: number; y: number; width: number; height: number }; footerRect: { x: number; y: number; width: number; height: number } | null; skuStampPos: { x: number; y: number } }`
  - `composeThermalPdf(sourceFiles: Map<string, ArrayBuffer>, orderedLabels: ParsedLabelPage[], settings: CropSettings, footerRenderer: (label: ParsedLabelPage) => Promise<Uint8Array>): Promise<Uint8Array>`

- [ ] **Step 1: Write the failing tests in `tests/pdfComposer.test.ts`**

Create real multi-page synthetic A4 (`595 × 842 pt`) PDF buffers in-memory with `pdf-lib` (one Meesho-sized top box, one Flipkart-sized centered top box):
1. Assert `computeLabelPlacement` keeps `labelRect` + `footerRect` inside `276 pt` width and above `skuStampPos.y` (`8 pt`), with `skuStampPos.x === 14`, never overlapping even when `cropBox` is tall (`555 × 640 pt`).
2. Assert `composeThermalPdf` rejects with validation error when `settings.footerEnabled === true` and `settings.shopName === '  '`.
3. Assert `composeThermalPdf` succeeds when `footerEnabled` is `true` (with valid Shop Name + fake 1×1 PNG bytes) OR `false`, and loading the output bytes back with `PDFDocument.load(...)` yields exact page count and exact `[288, 432]` page dimensions on every page.

- [ ] **Step 2: Run test to verify it fails**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/pdfComposer.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/lib/pdfComposer.ts`**

Load each source `ArrayBuffer` once into a `Map<string, PDFDocument>`, embed cropped bounding boxes via `outDoc.embedPage(srcPage, { left, bottom, right, top })` (preserving vector barcodes), embed Canvas footer PNG via `outDoc.embedPng`, and draw bottom-left SKU stamp using embedded `StandardFonts.HelveticaBold` at `x = 14`, `y = 8`.

- [ ] **Step 4: Run test to verify it passes**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/pdfComposer.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pdfComposer.ts tests/pdfComposer.test.ts
git commit -m "feat: add 4x6 vector PDF composer with footer and bottom-left SKU stamp"
```

---

### Task 8: Interactive Cropper UI Workspace & Settings Persistence

**Files:**
- Create: `src/hooks/useCropperSettings.ts`
- Create: `src/components/Dropzone.tsx`
- Create: `src/components/SettingsPanel.tsx`
- Create: `src/components/SkuSummaryBar.tsx`
- Create: `src/components/LabelPreviewGrid.tsx`
- Create: `src/components/LabelCropperWorkspace.tsx`
- Test: `tests/LabelCropperWorkspace.test.tsx`

**Interfaces:**
- Consumes: `src/types/label.ts`, `src/lib/stateLanguage.ts`, `src/lib/pdfParser.ts`, `src/lib/labelSort.ts`, `src/lib/fontLoader.ts`, `src/lib/footerCanvas.ts`, `src/lib/pdfComposer.ts`.
- Produces:
  - `<LabelCropperWorkspace defaultPlatformHint?: 'all' | 'meesho' | 'flipkart' />`

- [ ] **Step 1: Write the failing component tests in `tests/LabelCropperWorkspace.test.tsx`**

Render `<LabelCropperWorkspace />` in `jsdom` using `@testing-library/react`:
1. Assert Shop Name & Rating Footer toggle is ON by default and **Shop Name validation error** appears if user leaves Shop Name empty and attempts export (or shows inline validation message when Shop Name is cleared while toggle is ON).
2. Assert toggling Shop Name & Rating Footer OFF clears the error and allows export state.
3. Assert switching Meesho mode (`Label + Tax Invoice` vs `Shipping Label Only`), Sort mode, Thermal B&W vs Color, and Language Mode updates UI controls cleanly.

- [ ] **Step 2: Run test to verify it fails**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/LabelCropperWorkspace.test.tsx`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement hook and UI components**

- `useCropperSettings.ts`: persists `CropSettings` in `localStorage` (never pre-fills a fake Shop Name; starts `shopName: ''` so real sellers always enter their own or toggle footer off).
- `LabelPreviewGrid.tsx`: renders cropped A4 region thumbnail via `pdfjs-dist` Canvas + live Canvas footer preview + bottom-left SKU stamp overlay so the user sees an accurate `4×6"` preview before downloading, with per-card "Re-roll message" button and global "Shuffle All".
- `LabelCropperWorkspace.tsx`: coordinates multi-file PDF upload, font preloading (`ensureLanguageFontsLoaded`), validation, PDF download (`labels-4x6-sorted.pdf`), and Print (`window.open(blobUrl)` / hidden print iframe).

- [ ] **Step 4: Run test to verify it passes**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/LabelCropperWorkspace.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useCropperSettings.ts src/components/*.tsx tests/LabelCropperWorkspace.test.tsx
git commit -m "feat: add interactive 4x6 label cropper UI with live preview and SKU summary"
```

---

### Task 9: Multi-Page SEO Routes, Structured Data, Sitemap & Final Verification

**Files:**
- Create: `src/lib/seo.ts`
- Create: `src/components/SiteHeader.tsx`
- Create: `src/components/SeoContentSection.tsx`
- Modify: `src/app/layout.tsx`
- Modify: `src/app/page.tsx`
- Create: `src/app/meesho-label-cropper/page.tsx`
- Create: `src/app/flipkart-label-cropper/page.tsx`
- Create: `src/app/thermal-4x6-guide/page.tsx`
- Create: `src/app/sitemap.ts`
- Create: `src/app/robots.ts`
- Test: `tests/seo.test.ts`

**Interfaces:**
- Consumes: `src/components/LabelCropperWorkspace.tsx`, `src/lib/stateLanguage.ts`.
- Produces: Static HTML exports for `/`, `/meesho-label-cropper`, `/flipkart-label-cropper`, `/thermal-4x6-guide`, `/sitemap.xml`, `/robots.txt`.

- [ ] **Step 1: Write the failing test in `tests/seo.test.ts`**

Test `buildPageMetadata`, `buildSoftwareApplicationJsonLd`, and `buildFaqJsonLd` from `src/lib/seo.ts` return valid canonical paths, Open Graph tags, `SoftwareApplication` schema, and `FAQPage` schema.

- [ ] **Step 2: Run test to verify it fails**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" vitest run tests/seo.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/lib/seo.ts`, shared navigation/SEO content, routes, `sitemap.ts`, and `robots.ts`**

- Add `export const dynamic = 'force-static';` to `sitemap.ts` and `robots.ts` as required for `output: 'export'`.
- Wire `<LabelCropperWorkspace />` into `/`, `/meesho-label-cropper` (`defaultPlatformHint="meesho"`), and `/flipkart-label-cropper` (`defaultPlatformHint="flipkart"`), plus rich semantic seller guide on `/thermal-4x6-guide`.

- [ ] **Step 4: Run full test suite and Next.js static export build**

Run: `& "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" test && & "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" build`
Verify all Vitest tests pass and `out/` contains:
- `out/index.html`
- `out/meesho-label-cropper/index.html`
- `out/flipkart-label-cropper/index.html`
- `out/thermal-4x6-guide/index.html`
- `out/sitemap.xml`
- `out/robots.txt`
- `out/pdf.worker.min.mjs`

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add multi-page SEO routes, JSON-LD, sitemap, and verify static export"
```
