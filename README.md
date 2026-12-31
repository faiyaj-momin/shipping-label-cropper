<div align="center">

  <a href="https://croplabel.vercel.app/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./public/brand/og-banner-dark.png" />
      <source media="(prefers-color-scheme: light)" srcset="./public/brand/og-banner-light.webp" />
      <img alt="CropLabel — Crop. Customise. Ship. 4×6 Thermal Label Cropper" src="./public/brand/og-banner-dark.png" width="100%" />
    </picture>
  </a>

  <br />

  <p>
    <img src="./public/brand/croplabel-icon.png" alt="CropLabel Icon" width="44" height="44" />
  </p>

  <h1>CropLabel — Crop. Customise. Ship.</h1>

  <p>
    <strong>100% Client-Side Meesho &amp; Flipkart Shipping Label Cropper</strong><br />
    Convert A4 marketplace PDFs into vector-sharp <strong>4×6"</strong>, <strong>4×4"</strong>, or <strong>A4 4-up</strong> thermal sheets with Multi-SKU sorting, SKU stamps, packing picklists, and localized 5-star review footers in <strong>12 Indian languages</strong>.
  </p>

  <p>
    <a href="https://croplabel.vercel.app/">
      <img src="https://img.shields.io/badge/Live_Demo-croplabel.vercel.app-00A8A8?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
    </a>
    <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ffaiyaj-momin%2Fshipping-label-cropper">
      <img src="https://img.shields.io/badge/Deploy_to_Vercel-0A1445?style=for-the-badge&logo=vercel&logoColor=white" alt="Deploy to Vercel" />
    </a>
    <a href="https://github.com/faiyaj-momin/shipping-label-cropper">
      <img src="https://img.shields.io/badge/GitHub-Repository-0A1445?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repository" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js_15-Static_Export-0A1445?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15 Static Export" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-0A1445?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-00A8A8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/PDF.js_%2B_pdf--lib-Vector_Sharp-00A8A8?style=flat-square" alt="PDF.js and pdf-lib" />
    <img src="https://img.shields.io/badge/Privacy-Zero_Server_Uploads-008787?style=flat-square" alt="Zero Server Uploads" />
    <img src="https://img.shields.io/badge/Tests-14_Suites_·_103_Passed-0A1445?style=flat-square&logo=vitest&logoColor=white" alt="Vitest 103 Tests Passing" />
  </p>

</div>

---

## Visual UI Showcase

<table>
  <tr>
    <td width="50%" valign="top">
      <p align="center"><strong>1 · Studio Settings &amp; Dropzone</strong></p>
      <a href="./docs/screenshots/workspace-desktop.png">
        <img src="./docs/screenshots/workspace-desktop.png" alt="CropLabel Workspace Desktop UI" width="100%" />
      </a>
      <p><sub>Clean Navy (<code>#0A1445</code>) &amp; Teal (<code>#00A8A8</code>) workspace with <code>4×6"</code>, <code>4×4"</code>, and <code>A4 4-up</code> presets, Meesho crop modes, SKU/QTY toggles, and Live Footer Preview.</sub></p>
    </td>
    <td width="50%" valign="top">
      <p align="center"><strong>2 · Multi-SKU Batch &amp; Regional Previews</strong></p>
      <a href="./docs/screenshots/workspace-preview.png">
        <img src="./docs/screenshots/workspace-preview.png" alt="CropLabel Loaded PDF Previews with Multi-SKU Sort and Regional Footers" width="100%" />
      </a>
      <p><sub>Mixed Meesho + Flipkart batch auto-sorted Multi-SKU first, with Valmo/E-Kart/COD filters, bottom-left SKU stamp, <code>QTY</code> badge, and Bengali/Tamil rating footers.</sub></p>
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <p align="center"><strong>3 · Developer &amp; Architecture Page (<code>/about</code>)</strong></p>
      <a href="./docs/screenshots/about-developer.png">
        <img src="./docs/screenshots/about-developer.png" alt="CropLabel About the Developer Page" width="100%" />
      </a>
      <p align="center"><sub>Dedicated <code>/about</code> page featuring creator details, developer portrait, privacy philosophy, and technical stack.</sub></p>
    </td>
  </tr>
</table>

---

## Why CropLabel?

Indian marketplace sellers routinely deal with **A4 PDFs** where half the page is wasted space or full-width tax invoices, unsorted order queues, and zero feedback prompts on parcels. **CropLabel** turns raw portal downloads into thermal-ready print stacks in seconds—completely offline inside browser memory.

| Capability | Details |
| --- | --- |
| **100% Client-Side Privacy** | Buyer names, phone numbers, addresses, and GST invoices stay in your browser (`PDF.js` + `pdf-lib`). Zero uploads, zero login. |
| **Vector-Sharp Barcodes** | Embeds clipped original PDF vector pages (`288 × 432 pt` for `4×6"`)—barcodes never fuzz out on 203 DPI thermal printers. |
| **Dynamic Meesho Cropping** | Switch anytime between **Label + Tax Invoice** and **Shipping Label Only** without re-uploading (`Valmo`, `Shadowfax`, `Delhivery`, `Xpress Bees`, `Ecom Express`, `Blue Dart`, `DTDC`). |
| **Dynamic Flipkart E-Kart Crop** | Isolates the centered top shipping label through *Not for Resale / Printed at* while cleanly stripping the Tax Invoice below. |
| **3 Output Paper Formats** | `4×6"` (`100×150 mm` standard), `4×4"` (`100×100 mm` square), and `A4 4-up` (`4 labels/sheet` for inkjet/laser). |
| **Smart Dispatch Sorting** | Bubble **Multi-SKU** orders to the top (sorted descending by total qty), followed by single-SKU orders sorted `A → Z`, `Z → A`, or grouped by `Courier`. |
| **Packing Desk Guardrails** | Bottom-left SKU & quantity margin stamp, bold `[QTY > 1]` badge, Courier & COD/Prepaid filters, Duplicate Order ID detector, and Packing Picklist PDF. |
| **12 Indian Language Footers** | Auto-detects buyer state (`IN-XX` codes, Place of Supply, state names) to stamp high-contrast **Thermal B&W** or **Color** 5-star review cards (`SM` / `MD` / `LG`). |

---

## Architecture & Data Flow (Zero Uploads)

Every stage—PDF text parsing, geometry cropping, state-to-language resolution, canvas footer rasterization, and final PDF assembly—runs locally in the browser:

```mermaid
flowchart LR
  A["A4 Meesho / Flipkart PDFs"] --> B["PDF.js Local Worker<br/>(Extract text anchors & bounds)"]
  B --> C{"Platform & State<br/>Detector"}
  C -->|Meesho| D["Label + Invoice<br/>or Label Only Crop"]
  C -->|Flipkart| E["Centered E-Kart<br/>Top Label Crop"]
  C -->|Buyer State / IN-XX| F["12-Language<br/>Rating Footer Engine"]
  D --> G["SKU Priority Sorter<br/>& Courier/COD Filters"]
  E --> G
  F --> H["HTML5 Canvas (300 DPI)<br/>Thermal B&W or Color Card"]
  G --> I["pdf-lib Vector Composer<br/>4×6 / 4×4 / A4 4-up + Picklist"]
  H --> I
  I --> J["croplabel_&lt;platform&gt;_&lt;YYYY-MM-DD&gt;.pdf"]
```

---

## Seller Quick-Start & Export Filenames

1. **Drop One or Multiple PDFs** onto the workspace (mix Meesho and Flipkart files freely).
2. **Choose Paper Size & Crop Mode** (`4×6"`, `4×4"`, or `A4 4-up`; toggle Meesho `Label + Tax Invoice` vs `Shipping Label Only` live without re-uploading).
3. **Configure Packing & Footer Options:**
   - Keep **Multi-SKU First** sorting enabled + **Bottom-Left SKU Stamp** + **Bold `[QTY > 1]` Badge**.
   - Enter your **Shop Name** (required when footer is active), set star rating, pick `SM` / `MD` / `LG` font size, and leave **Auto by Customer State** enabled.
4. **Filter & Export:** Filter by Courier (`Valmo`, `E-Kart`, etc.) or Payment (`COD` / `Prepaid`), clear duplicate Order IDs if flagged, download a **Picklist PDF**, or click **Download PDF / Print Labels**.

### IST Download Naming Convention (`Asia/Kolkata`)

Downloaded PDFs are automatically dated in **Indian Standard Time (`YYYY-MM-DD`)**:

| Export Mode | Filename Pattern | Example (`2026-12-31` IST) |
| --- | --- | --- |
| **`4×6"` Labels** | `croplabel_<platform>_<YYYY-MM-DD>.pdf` | `croplabel_meesho_2026-12-31.pdf` |
| **`4×4"` Labels** | `croplabel_<platform>_4x4_<YYYY-MM-DD>.pdf` | `croplabel_flipkart_4x4_2026-12-31.pdf` |
| **`A4 4-up` Labels** | `croplabel_<platform>_a4-4up_<YYYY-MM-DD>.pdf` | `croplabel_meesho-flipkart_a4-4up_2026-12-31.pdf` |
| **Packing Picklist** | `croplabel_picklist_<platform>_<YYYY-MM-DD>.pdf` | `croplabel_picklist_meesho_2026-12-31.pdf` |

---

## App Routes & SEO Pages

| Route | Purpose |
| --- | --- |
| [`/`](https://croplabel.vercel.app/) | Combined Meesho & Flipkart Thermal Label Cropper workspace |
| [`/meesho-label-cropper`](https://croplabel.vercel.app/meesho-label-cropper/) | Dedicated Meesho supplier landing page (`Label + Invoice` vs `Label Only`) |
| [`/flipkart-label-cropper`](https://croplabel.vercel.app/flipkart-label-cropper/) | Dedicated Flipkart E-Kart Logistics cropper & `IN-XX` footer guide |
| [`/thermal-4x6-guide`](https://croplabel.vercel.app/thermal-4x6-guide/) | `100×150 mm` / `203 DPI` thermal printer setup & Multi-SKU packing guide |
| [`/about`](https://croplabel.vercel.app/about/) | Developer profile, privacy architecture & tech stack showcase |

<details>
<summary><strong>Supported 12 Indian State Languages (Click to expand)</strong></summary>

| Language | Auto-Detected States & Union Territories |
| --- | --- |
| **English (`en`)** | Pan-India fallback, Goa, Chandigarh, J&K, Ladakh, North-East states & UTs |
| **Hindi (`hi`)** | UP, Bihar, MP, Rajasthan, Haryana, Delhi, Jharkhand, Chhattisgarh, Uttarakhand, HP |
| **Bengali (`bn`)** | West Bengal, Tripura |
| **Tamil (`ta`)** | Tamil Nadu, Puducherry |
| **Telugu (`te`)** | Andhra Pradesh, Telangana |
| **Marathi (`mr`)** | Maharashtra |
| **Odia (`or`)** | Odisha |
| **Gujarati (`gu`)** | Gujarat, Dadra & Nagar Haveli and Daman & Diu |
| **Kannada (`kn`)** | Karnataka |
| **Malayalam (`ml`)** | Kerala, Lakshadweep |
| **Punjabi (`pa`)** | Punjab |
| **Assamese (`as`)** | Assam |

</details>

---

## Developer Setup (`pnpm`)

### Prerequisites
- **Node.js** `>= 20`
- **pnpm** package manager (`npm install -g pnpm` or standalone installer)

### Local Commands

```bash
# 1. Clone the repository
git clone https://github.com/faiyaj-momin/shipping-label-cropper.git
cd shipping-label-cropper

# 2. Install dependencies (automatically copies pdf.worker.min.mjs to public/)
pnpm install

# 3. Start local dev server
pnpm dev

# 4. Run full Vitest test suite (14 suites, 103 tests)
pnpm test

# 5. Typecheck & build static production export (outputs ./out)
pnpm exec tsc --noEmit && pnpm build
```

<details>
<summary><strong>Windows pnpm Note &amp; Environment Variables</strong></summary>

- If `pnpm` fails on Windows because Node's `corepack` shim cannot locate `corepack\dist\pnpm.js`, invoke the standalone binary directly:
  ```powershell
  & "$env:LOCALAPPDATA\pnpm\bin\pnpm.cmd" install
  ```
- Optional canonical site URL override for SEO metadata, `sitemap.xml`, and OpenGraph tags (defaults to `https://croplabel.vercel.app`):
  ```env
  NEXT_PUBLIC_SITE_URL=https://your-domain.com
  ```

</details>

<details>
<summary><strong>Project Structure (Click to expand)</strong></summary>

```text
shipping-label-cropper/
├── docs/screenshots/              # Real desktop & /about UI screenshots for README
├── public/
│   ├── brand/                     # CropLabel logos, icons, OG banners & developer portrait
│   ├── manifest.webmanifest       # PWA install metadata (#0A1445 theme)
│   └── pdf.worker.min.mjs         # Copied locally by scripts/copy-pdf-worker.mjs
├── scripts/
│   └── copy-pdf-worker.mjs        # Copies pdfjs-dist worker into public/ on install/build
├── src/
│   ├── app/                       # Next.js App Router static pages (/ , /meesho-label-cropper, /flipkart-label-cropper, /thermal-4x6-guide, /about)
│   ├── components/                # Workspace UI (SiteHeader, SettingsPanel, Dropzone, SkuSummaryBar, LabelPreviewGrid, SeoContentSection)
│   ├── data/stateMessages.json    # Localized thank-you message bank across 12 languages
│   ├── hooks/                     # localStorage-backed settings hook & validation
│   ├── lib/                       # PDF parser, PDF composer, Picklist PDF, SKU sorter, Footer Canvas renderer, IST filename helper, SEO helpers
│   └── types/label.ts             # Shared TypeScript interfaces
└── tests/                         # 14 Vitest test files (103 unit & React workspace tests)
```

</details>

---

## Creator & Maintainer

<table>
  <tr>
    <td width="130" align="center" valign="middle">
      <a href="https://croplabel.vercel.app/about/">
        <img src="./public/brand/developer-faiyaj.webp" alt="Md Faiyaj Momin" width="110" />
      </a>
    </td>
    <td valign="middle">
      <strong>Md Faiyaj Momin</strong> — <em>Full-Stack &amp; E-Commerce Tool Builder</em><br />
      <sub><em>"Learning · Building · Growing — Slow life, Big dreams."</em></sub><br /><br />
      <a href="https://github.com/faiyaj-momin">
        <img src="https://img.shields.io/badge/GitHub-faiyaj--momin-0A1445?style=flat-square&logo=github&logoColor=white" alt="GitHub" />
      </a>
      <a href="mailto:ansari036m@outlook.com">
        <img src="https://img.shields.io/badge/Email-ansari036m%40outlook.com-00A8A8?style=flat-square&logo=gmail&logoColor=white" alt="Email" />
      </a>
    </td>
  </tr>
</table>
