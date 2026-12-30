# Meesho & Flipkart Thermal Label Cropper — Design Document

**Date:** 2026-12-30  
**Workspace:** `d:\label cropper`  
**Stack:** Next.js (App Router, `output: 'export'`), TypeScript, Tailwind CSS, `pnpm`  

---

## 1. Intent & Why

Indian e-commerce sellers on **Meesho** and **Flipkart** download shipping labels as A4 PDFs with large blank margins (Meesho) or separate full-width invoices (Flipkart), which cannot be printed cleanly on **4×6 inch thermal printers** without cropping. Sellers also pack orders faster when labels are **sorted by SKU ID** (with multi-SKU orders prioritized first), stamped with the **SKU at the bottom-left** for instant visual picking, and enhanced with a **shop-branded thank-you & rating footer** written in the **customer's local state language**.

This web app lets sellers drop one or more Meesho/Flipkart PDFs in their browser, automatically crop every order to **4×6 inch (`288 × 432 pt`)**, sort by **Multi-SKU (Qty descending) + SKU ID**, stamp the **SKU** cleanly at the bottom-left, and render a crisp thermal-ready **Shop Name + State-Language Rating Footer** — completely client-side, with zero backend uploads.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Dual-Platform Auto-Detection & Cropping (4×6" output):**
  - **Meesho:** Default to **Label + Tax Invoice** cropped tightly to the outer border; provide an optional **Shipping Label Only** toggle (cropping above the `TAX INVOICE` divider).
  - **Flipkart:** Crop the **centered top Shipping Label box** (excluding the full-width bottom tax invoice).
  - **Multi-file batching:** Accept multiple PDFs in one session (mixed Meesho and/or Flipkart) and export one combined `4×6"` output PDF.
- **SKU Extraction, Multi-SKU First Sorting & Summary:**
  - Extract all SKU line items and `Qty` per label page.
  - **Sorting rules:**
    - **Multi-SKU orders first:** Any label containing `> 1` distinct SKUs is grouped at the **very beginning** of the output, sorted in **descending order of total Qty** (highest Qty first).
    - **Single-SKU orders next:** Sorted by **SKU ID** (`A → Z` default, or `Z → A`), with secondary tie-break by `Qty` descending (or `Original PDF Order` if sorting is turned off).
  - **SKU Summary Bar:** Displays both label count and total piece count per SKU (e.g., `Multi-SKU: 2 labels (5 pcs)`, `BS_PURPLE_: 2 labels (2 pcs)`).
- **Bottom-Left SKU Stamping:**
  - Stamp the order's SKU(s) cleanly at the **bottom-left corner** of every `4×6"` output page with a **16–20 px equivalent left margin** (`~12–14 pt` from the left edge / `~6–8 pt` from bottom edge at screen scale, rendered cleanly below the footer or in the bottom-left margin without overlapping barcodes or footer text).
  - For single-SKU orders: e.g. `SKU: BS_PURPLE_ (Qty: 1)` (or `BS_PURPLE_ × 1`); for multi-SKU orders: concise comma/plus-separated SKUs + total qty.
- **Shop Name & Rating Footer (Toggleable + Validated):**
  - Controlled by a clear **Shop Name & Rating Footer toggle**.
  - **Validation:** When the Shop Name / Footer feature is toggled **ON** and the **Shop Name** input is blank/whitespace, display an inline **validation error** and block PDF export until the user either enters a Shop Name or toggles the feature OFF. Never stamp a hardcoded placeholder name onto real parcels.
  - **Visual structure (calibrated from `Example expected output BN.png` & `example expected output.png`, `1086 × 1448 px`):**
    1. Minimal twin-leaf botanical mark centered above horizontal divider lines flanking the uppercase **Shop Name**.
    2. Centered banner ribbon/pill with the localized **Thank You headline** (`Thank you for shopping with us!` / localized).
    3. **Platform-aware rating message** (automatically substitutes `Meesho` or `Flipkart` depending on each label's platform).
    4. **5-star rating graphic + numeric score** (e.g., `4.3 / 5`, configurable rating `1.0–5.0` and optional hide-stars toggle).
    5. Closing feedback line between horizontal divider lines.
  - **Two visual presets:**
    - **Thermal B&W (Default):** Pure monochrome black & white (black ribbon with white text, solid/outlined B&W stars, crisp lines) matching `Example expected output BN.png`.
    - **Color:** Warm beige pill with yellow accent rays and gold stars matching `example expected output.png`.
- **Indian State Language Mapping + Random Message Pool (`stateMessages.json`):**
  - Detect the customer's Indian state/UT from each label's shipping address.
  - Map state → regional language (`bn`, `hi`, `ta`, `te`, `mr`, `or`, `gu`, `kn`, `ml`, `pa`, `as`, `en`).
  - Maintain a standalone JSON file (`src/data/stateMessages.json`) where **every supported language has 10–20 distinct messages**.
  - Pick a **random message** from the matched language's pool for each label (stored per label in UI state so live preview matches export 1:1, with a global "Shuffle All" and per-label "Re-roll" button, plus a Language Mode selector: `Auto by Customer State` or force a specific language).
- **SEO-First Static Web App:**
  - Built with Next.js App Router using `output: 'export'` so every route pre-renders full static HTML, metadata, Open Graph tags, `sitemap.xml`, `robots.txt`, and `SoftwareApplication` / `FAQPage` JSON-LD while executing 100% of PDF work in the browser.

### Non-Goals
- No user accounts, login, backend API, or database storage.
- No direct USB/Bluetooth thermal printer driver SDK integration (users print the exported `4×6"` PDF via browser/OS print dialog).
- No Amazon, Myntra, or GlowRoad parsers in v1 (parser interface is modular for future additions).
- No real customer sample PDFs committed to the repository (sample calibration relies on the inspected Drive files locally; automated unit tests use synthetic anonymized PDF fixtures with identical layout geometry).

### Anti-Goals
- **Never break Indic Unicode shaping:** Never draw Bengali, Hindi, Tamil, Telugu, Odia, etc. directly with `pdf-lib` font text drawing. Always render the footer via browser HTML5 Canvas (native HarfBuzz text shaping) at high DPI.
- **Never rasterize shipping barcodes/QR codes:** Always embed the cropped PDF label region as a native vector `PDFEmbeddedPage` in `pdf-lib` so thermal scanners read sharp vector bars.
- **Never transmit customer PII:** Customer names, addresses, and GSTINs stay strictly in client memory.

---

## 3. Observed PDF Geometry & Extraction Spec

Calibrated directly against the user's Google Drive samples:
- Meesho (`meesho_Sub_Order_Labels_4dcf2f13-8510-4f77-b7a7-6ab7a6b32ff6.pdf`, 8 pages)
- Flipkart (`order__1798020688892 (1).pdf`, `order__1798175088127 (1).pdf`, 1 page each)

### Meesho (`595 × 842 pt` A4)
- **Layout:** Top ~72% holds one bordered rectangle containing Shipping Label + `Product Details` (`SKU`, `Size`, `Qty`, `Color`, `Order No.`) + `TAX INVOICE`. Bottom ~28% is blank.
- **Observed height variation:** Invoice height varies slightly per order (e.g., Page 6 intra-state West Bengal has `SGST @2.5%` + `CGST @2.5%` across 2 rows; inter-state pages have 1 `IGST @5.0%` row; descriptions wrap 2–5 lines).
- **Dynamic Crop Anchors (`pdfjs-dist` text item coordinates, bottom-left PDF origin):**
  - `xLeft` / `xRight`: Outer bordered table spans nearly full width (~`12 pt` to `583 pt`). Use detected text min/max X padded to outer box (`~12..583 pt`).
  - `yTop`: Top edge above `Customer Address` / `COD:` / `Prepaid:` / `Check the payable amount` (`+14 pt` padding).
  - `yBottom`:
    - **Label + Tax Invoice (Default):** Just below the `"includes discounts for your city"` / `"Tax is not payable on reverse charge basis"` disclaimer line (`-12 pt` padding; fallback `~230 pt`).
    - **Shipping Label Only:** Just above the `TAX INVOICE` / `Original For Recipient` header line (`+8 pt` above that line, keeping the `Product Details` SKU/Size/Qty/Order No. bar inside the crop).
- **Field Extraction:**
  - **SKUs & Qty:** Locate the `Product Details` header row (`SKU`, `Size`, `Qty`, `Color`, `Order No.`) and read all item rows between `Product Details` and `TAX INVOICE` by column X-ranges (`SKU` column → e.g. `BS_PURPLE_`, `DC_COM2_7FT_PINK_m`; `Qty` column → integer `1`, `2`, etc.).
  - **Customer State:** Parse from `Customer Address` block (line containing the 6-digit PIN code, e.g., `rayamangalam, Tamil Nadu, 603105` → `Tamil Nadu`; `kolkata, West Bengal, 700003` → `West Bengal`; `dekiyajuli, Assam, 784111` → `Assam`), with fallback to `Place of Supply: <State>` in the invoice section.

### Flipkart (`595 × 842 pt` A4)
- **Layout:** Centered narrow Shipping Label in the top ~44% of the page (`x ≈ 188..408 pt`), separated horizontally from the full-width `Tax Invoice` below.
- **Dynamic Crop Anchors:**
  - Anchor horizontally to the centered Shipping Label text bounds (`STD`, `Ordered through`, `Shipping/Customer address`, `Sold By:`, `SKU ID | Description`, `Not for resale.`) with horizontal padding (`±12 pt`; fallback `x: [185, 410]`).
  - `yTop`: Just above `STD` / `E-Kart Logistics` (`+14 pt` padding).
  - `yBottom`: Just below `"Not for resale. Printed at..."` (`-10 pt` padding; fallback `~455 pt`).
- **Field Extraction:**
  - **SKUs & Qty:** Locate rows under `SKU ID | Description | QTY` inside the Shipping Label bounds; extract SKU before `|` (e.g., `BS1_BEIGE`, `BS2-PINK`) and integer from the `QTY` column.
  - **Customer State:** Parse from `Shipping/Customer address:` line ending in `- <PIN>, IN-<CODE>` (e.g., `KOLKATA - 700015, IN-WB` → `IN-WB` → `West Bengal`), with fallback to full state name matching.

### Multi-Page & Unknown Pages
- Standard Meesho/Flipkart downloads emit 1 order per page (`Sub_Order_Labels`). If a page fails platform detection (`unknown`), retain it in a separate *"Unrecognized"* section at the end with full-width fallback crop and a visible warning badge rather than silently dropping it.

---

## 4. `4×6"` Composition, Footer Canvas & Indic Font Pipeline

### `4×6"` Output Page Geometry (`288 × 432 pt`)
- **Outer safe margin:** `6 pt` (~2.1 mm) on top/right/left, reserving a compact bottom strip for the **SKU Stamp** (`~16–18 pt` tall, left-aligned with `14 pt` ≈ **18–19 px** left margin at 96 DPI).
- **Printable region above SKU stamp:** `width = 276 pt`, `height = 404 pt`.
- **Footer placement (when enabled):**
  - Rendered at **full `276 pt` printable width** for both Meesho and Flipkart (maximizes readability of regional scripts on 4" thermal paper, centered cleanly below Flipkart's narrower label as well as Meesho's full-width label).
  - Compact fixed aspect ratio (`1150 × 336 px` Canvas → `276 × ~80.6 pt` on PDF).
  - Remaining height for cropped label (`gap = 6 pt`): `404 - 80.6 - 6 = 317.4 pt`.
  - Label is scaled proportionally (`scale = min(276 / cropW, availableH / cropH)`) and centered horizontally at the top of the printable region — fitting Meesho `Label + Invoice` (`276 × 291 pt`), Meesho `Label Only` (`276 × 149 pt`), and Flipkart `Shipping Label` (`~194 × 317 pt`) cleanly on a single `4×6"` page without clipping or overflow.
  - When the footer is toggled **OFF**, the cropped label scales up to fill the available `276 × 404 pt` space above the bottom-left SKU stamp.

### Bottom-Left SKU Stamp (Vector PDF Text)
- Drawn directly onto the `4×6"` PDF page using `pdf-lib` Helvetica Bold (`8.5–9 pt`), positioned at `x = 14 pt` (~18–20 px visual margin from left edge) and `y = 8 pt` from bottom edge.
- Format:
  - Single SKU: `SKU: BS_PURPLE_  (Qty: 1)`
  - Multi-SKU: `MULTI-SKU (Total Qty: 3): BS_PURPLE_ ×2, BS_BEIGE_1 ×1` (truncated gracefully if extremely long so it stays inside `276 pt`).

### On-Demand Google Fonts Loading for 11+ Indic Scripts
- Load Google Fonts stylesheets dynamically (or via preconfigured `<link>` / `FontFace` injection) **only for the languages actually detected/selected** in the uploaded batch:
  - `Noto Sans` (`en`)
  - `Noto Sans Bengali` (`bn`, `as`)
  - `Noto Sans Devanagari` (`hi`, `mr`)
  - `Noto Sans Tamil` (`ta`)
  - `Noto Sans Telugu` (`te`)
  - `Noto Sans Oriya` (`or`)
  - `Noto Sans Gujarati` (`gu`)
  - `Noto Sans Kannada` (`kn`)
  - `Noto Sans Malayalam` (`ml`)
  - `Noto Sans Gurmukhi` (`pa`)
- Before rendering any Canvas footer, await `document.fonts.load('700 28px "<FontFamily>"')` and `document.fonts.ready` (with timeout fallback to OS Indic fonts so offline usage still renders cleanly without hanging).

---

## 5. State-Language JSON Schema (`src/data/stateMessages.json`)

Each language entry contains **10–20 distinct messages** (12–15 curated polite e-commerce rating CTAs per language) using `{platform}` (`Meesho` / `Flipkart`):

```json
{
  "stateToLanguage": {
    "west bengal": "bn",
    "in-wb": "bn",
    "wb": "bn",
    "tripura": "bn",
    "assam": "as",
    "in-as": "as",
    "tamil nadu": "ta",
    "in-tn": "ta",
    "maharashtra": "mr",
    "in-mh": "mr",
    "odisha": "or",
    "orissa": "or",
    "in-or": "or",
    "in-od": "or",
    "andhra pradesh": "te",
    "in-ap": "te",
    "telangana": "te",
    "in-tg": "te",
    "in-ts": "te",
    "karnataka": "kn",
    "in-ka": "kn",
    "kerala": "ml",
    "in-kl": "ml",
    "gujarat": "gu",
    "in-gj": "gu",
    "punjab": "pa",
    "in-pb": "pa",
    "uttar pradesh": "hi",
    "bihar": "hi",
    "jharkhand": "hi",
    "madhya pradesh": "hi",
    "rajasthan": "hi",
    "haryana": "hi",
    "delhi": "hi",
    "nct of delhi": "hi",
    "uttarakhand": "hi",
    "chhattisgarh": "hi",
    "himachal pradesh": "hi"
  },
  "languages": {
    "en": {
      "label": "English",
      "fontFamily": "Noto Sans",
      "thankYouTitle": "Thank you for shopping with us!",
      "closingLine": "Your feedback means a lot to us.",
      "messages": [
        "Loved your purchase? Please share your experience and rate us on {platform}.",
        "... (12–15 distinct messages)"
      ]
    },
    "bn": {
      "label": "Bengali (বাংলা)",
      "fontFamily": "Noto Sans Bengali",
      "thankYouTitle": "আপনার কেনাকাটার জন্য ধন্যবাদ!",
      "closingLine": "আপনার মূল্যবান মতামত আমাদের জন্য খুবই গুরুত্বপূর্ণ।",
      "messages": [
        "আমাদের পণ্য ও পরিষেবার অভিজ্ঞতা কেমন ছিল, অনুগ্রহ করে {platform}-তে রেটিং ও রিভিউ দিয়ে জানান।",
        "... (12–15 distinct messages)"
      ]
    }
  }
}
```
- All 28 Indian states & 8 UTs mapped (unmapped/English-official states like Goa, Chandigarh, J&K, Ladakh, Nagaland, Meghalaya, Mizoram, Arunachal Pradesh, Sikkim, Puducherry, A&N, Lakshadweep, DNH&DD default to `en`).

---

## 6. UI, Settings & SEO Multi-Page Architecture

### Interactive Tool Controls
- **Upload Dropzone:** Multi-file drag & drop for Meesho & Flipkart PDFs.
- **Settings Panel (`localStorage` persisted):**
  - **Meesho Crop Mode:** `Label + Tax Invoice (Default)` | `Shipping Label Only`
  - **Sorting:** `Multi-SKU First (Qty Desc) + SKU A → Z (Default)` | `Multi-SKU First + SKU Z → A` | `Original PDF Order`
  - **Bottom-Left SKU Stamp:** Toggle `ON (Default)` / `OFF`
  - **Shop Name & Rating Footer:**
    - Toggle `ON (Default)` / `OFF`
    - **Shop Name** input (required when toggle is ON — shows inline error & disables Export if empty)
    - **Rating Score** (`4.3` default, `1.0–5.0`, plus optional hide-stars toggle)
    - **Style:** `Thermal B&W (Default)` | `Color`
    - **Language Mode:** `Auto by Customer State (Default)` | `Force Language`
    - **Shuffle All Messages** button
- **SKU Summary & Live Label Grid:**
  - SKU breakdown pills showing label counts & total pieces.
  - Per-label preview card showing Platform badge, SKU(s) & Qty, State → Language, randomly selected message (with per-card "Re-roll" button), and a **live 4×6" visual preview** (rendered via Canvas/PDF preview) before downloading.
- **Export Actions:**
  - **Download 4×6" PDF** (`labels-4x6-sorted.pdf`) + **Print** button.

### Multi-Page SEO Structure (`output: 'export'`)
- `/` — Main Meesho & Flipkart 4×6 Thermal Label Cropper + How-To + FAQ + `SoftwareApplication` & `FAQPage` JSON-LD.
- `/meesho-label-cropper` — Dedicated Meesho landing page + pre-configured tool.
- `/flipkart-label-cropper` — Dedicated Flipkart landing page + pre-configured tool.
- `/thermal-4x6-guide` — Guide for 4×6 thermal printing, SKU batch picking, and regional-language rating inserts.
- `src/app/sitemap.ts` & `src/app/robots.ts` configured with `export const dynamic = 'force-static'`.

---

## 7. Design Calls & Items Left to Builder

### Design Calls Made
- **Next.js App Router (`output: 'export'`) + `pnpm`:** Per user choice for multi-page static SEO with zero backend.
- **Hybrid Vector + Canvas Footer (`pdfjs-dist` + `pdf-lib`):** Preserves crisp vector barcodes/QR codes while using browser HarfBuzz text shaping for all 12 languages.
- **Flipkart Footer Width:** Full `276 pt` printable width below the centered Flipkart shipping label so regional text remains large and legible on 4" thermal paper.
- **4×6" Proportional Scaling:** Cropped label scales proportionally into `276 × (404 - footerH - 6)` so even tall CGST/SGST Meesho invoices never clip or spill onto an extra blank page.
- **Privacy in Tests:** Real Drive sample PDFs are not committed to the repo; unit tests use anonymized synthetic PDFs matching the same geometry.

### Left to the Builder
- Tailwind CSS visual styling, responsive layout, and exact component tree (`Dropzone`, `SettingsPanel`, `SkuSummaryBar`, `LabelPreviewGrid`, `SeoContent`).
- Exact `pdfjs-dist` static worker bundling compatible with Next.js `output: 'export'` (e.g., copying `pdf.worker.min.mjs` to `public/`).
- Unit tests for platform detection, SKU/Qty/State extraction, Multi-SKU-first sorting, state-to-language normalization, and crop bounding box math.
