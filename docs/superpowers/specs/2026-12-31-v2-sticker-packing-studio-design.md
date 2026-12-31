# Label Cropper v2 — Sticker & QR Footer Studio + Packing Productivity Design Spec

**Date:** 2026-12-31  
**Branch:** `feat/v2-sticker-packing-studio` (worktree `.worktrees/v2-studio`)  
**Base Commit:** `6a03162` (`main`)

---

## 1. Overview & Goals

Build v2 enhancements on top of the existing client-side Next.js (`output: 'export'`) Meesho & Flipkart Label Cropper without touching `main` until all tests and builds pass:

1. **WhatsApp-Style Monochrome & ASCII Art Sticker Studio**
   - Built-in gallery of 6 high-contrast thermal B&W / kaomoji stickers (`happy-box`, `namaste`, `five-star`, `thumbs-up`, `thank-you-heart`, `kaomoji-sparkle`).
   - Custom image upload (`.webp`, `.png`, `.jpg` — including WhatsApp stickers) resized client-side (`<= 256×256 px`, trimmed transparent margins) and rendered in two selectable modes:
     - **Dithered B&W (`dither`):** 1-bit Floyd-Steinberg error-diffusion dithering with adjustable luminance threshold (`40–220`, default `128`).
     - **ASCII Mosaic (`ascii`):** Luminance-grid conversion to density characters (`@ # % * + : . `) rendered in crisp monospace typography.
   - Side-by-side footer placement (`Left` or `Right` toggle).
2. **WhatsApp / Support QR Code & Promo/Coupon Line**
   - Offline QR generation using `qrcode`: accepts either a 10-digit Indian WhatsApp number (auto-normalized to `https://wa.me/91<10digits>`) or any `http(s)://` URL, with customizable short caption (e.g. `WhatsApp Support`).
   - Inline validation error (`role="alert"`) when `footerEnabled && qrEnabled` and QR input is empty/invalid.
   - Automatic side balancing: if both Sticker and QR are enabled, Sticker sits on `stickerSide` (`left`/`right`) and QR automatically sits on the opposite side while the Shop Name, Thank-You Ribbon, State-Language CTA, Stars, and Promo/Closing Line remain centered cleanly.
   - Optional Promo/Coupon text line rendered inside the footer (replacing the default closing line or displayed as a bold coupon line).
3. **Packing & Dispatch Productivity**
   - **Bold `[QTY: N]` Warning Badge:** Drawn at the bottom-right of any order where `totalQty > 1` (toggleable, ON by default), with bottom-left SKU stamp width dynamically constrained so SKU stamp and `[QTY: N]` badge never collide.
   - **Payment Type (`COD` / `Prepaid`) & Courier Filtering + Grouping:** Parse `COD` vs `Prepaid` on both Meesho and Flipkart labels; provide Courier & Payment filter pills in the workspace plus a `"Courier → Multi-SKU → SKU A–Z"` sort mode.
   - **Duplicate Order ID Guard:** Detect duplicate non-empty `Order ID`s across uploaded files, show a warning banner with a one-click **"Remove Duplicates"** action.
   - **Printable Picklist Summary:** Compute order/piece/courier/COD/Prepaid totals and per-SKU pick table; provide both a **"Include Picklist as Page 1"** toggle in the main PDF and a standalone **"Download Picklist PDF"** button.
4. **Paper Size Presets (`4×6"`, `4×4"`, `A4 4-up`)**
   - `4×6"` (`288 × 432 pt`, default), `4×4"` (`288 × 288 pt`, gently hints Meesho `Label Only` while still allowing override), and `A4 4-up` (`595 × 842 pt`, 2×2 grid of 4 cropped labels per sheet with dashed cut lines).
   - Live preview grid adapts its card aspect ratio (`2:3`, `1:1`, or `4-up` cell preview) to match the chosen paper preset.

---

## 2. Constraints & Non-Goals

- 100% client-side in-browser execution (`output: 'export'`, zero server APIs).
- Shipping labels remain native PDF vectors (`pdf-lib` `embedPage`); footers, stickers, and QR codes render via HTML5 Canvas (`1150 × 336 px`) + `qrcode` matrix; Picklist pages use vector `pdf-lib` tables.
- Backward-compatible `localStorage` hydration (`sanitizeSettings` merges new defaults gracefully over v1 stored settings).
- No real customer PDFs committed to git; tests use synthetic fixtures and mocked Canvas/PDF buffers where appropriate.
