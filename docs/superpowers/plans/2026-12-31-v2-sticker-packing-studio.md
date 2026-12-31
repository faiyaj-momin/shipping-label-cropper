# Label Cropper v2 — Implementation Plan

**Branch:** `feat/v2-sticker-packing-studio` (`d:\label cropper\.worktrees\v2-studio`)  
**Spec:** `docs/superpowers/specs/2026-12-31-v2-sticker-packing-studio-design.md`

## Tasks

1. **Dependencies, Types & Settings Persistence**
   - Install `qrcode` + `@types/qrcode` via `pnpm`.
   - Extend `src/types/label.ts` (`PaymentType`, `PaperSize`, `StickerMode`, `StickerRenderStyle`, `StickerSide`, `StickerPresetId`, updated `SortMode`, `ParsedLabelPage.paymentType`, v2 `CropSettings` fields).
   - Update `src/hooks/useCropperSettings.ts` with v2 defaults and `sanitizeSettings`.
   - Update existing test `makeSettings` helpers (`tests/labelSort.test.ts`, `tests/pdfComposer.test.ts`).

2. **PDF Parser Payment Extraction & Row-Grouped Flipkart Tax Divider**
   - Update `src/lib/pdfParser.ts` to extract `paymentType` (`'cod' | 'prepaid' | 'unknown'`) for Meesho and Flipkart, and use `groupItemsIntoRows` for Flipkart `Tax Invoice` detection.
   - Add tests in `tests/pdfParser.test.ts`.

3. **Filtering, Courier Grouping, Duplicate Guard, Validation & Picklist Data**
   - Update `src/lib/labelSort.ts`: `filterParsedLabels`, `'courier-sku-asc'` sort mode, `findDuplicateOrderIds`, `deduplicateByOrderId`, `buildPicklistSummary`, and QR URL validation in `validateCropSettings`.
   - Add tests in `tests/labelSort.test.ts`.

4. **Offline QR Generator (`src/lib/qrGenerator.ts`) & Sticker Engine (`src/lib/stickerEngine.ts`)**
   - `normalizeQrTarget`, `generateQrMatrix`, `drawQrCodeOnCanvas` with tests (`tests/qrGenerator.test.ts`).
   - 6 monochrome WhatsApp-style preset stickers, `floydSteinbergDither`, `imageDataToAsciiGrid`, `drawStickerOnCanvas`, `prepareCustomStickerDataUrl` with tests (`tests/stickerEngine.test.ts`).

5. **Footer Canvas v2 (`src/lib/footerCanvas.ts`)**
   - Side-by-side Sticker & QR slot geometry (single side vs dual opposite sides), promo/coupon line rendering, proportional center column scaling, and updated tests (`tests/footerCanvas.test.ts`).

6. **Picklist Vector PDF (`src/lib/picklistPdf.ts`) & Multi-Paper PDF Composer (`src/lib/pdfComposer.ts`)**
   - `composePicklistPages` + `buildPicklistPdf` (`4×6"`, `4×4"`, `A4` formats).
   - Update `src/lib/pdfComposer.ts`: `4×6"`, `4×4"`, `A4 4-up` (2×2 grid with dashed cut lines), bold `[QTY: N]` badge for `totalQty > 1`, dynamic SKU stamp max-width when badge is shown, optional Page 1 Picklist prepend.
   - Tests in `tests/picklistPdf.test.ts` and `tests/pdfComposer.test.ts`.

7. **Workspace UI, Filter Pills, Duplicate Warning, Sticker & QR Studio**
   - Update `SettingsPanel.tsx`, `SkuSummaryBar.tsx`, `LabelPreviewGrid.tsx`, `LabelCropperWorkspace.tsx`, and SEO guide copy where appropriate.
   - Update & expand `tests/LabelCropperWorkspace.test.tsx`.

8. **Full Verification, Merge to `main` & Cleanup**
   - Run full `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build` inside `.worktrees/v2-studio`.
   - Merge `feat/v2-sticker-packing-studio` into `main`, verify tests & build on `main`, remove `.worktrees/v2-studio`, delete `feat/v2-sticker-packing-studio`, and push `main` if requested (or leave ready / push cleanly).
