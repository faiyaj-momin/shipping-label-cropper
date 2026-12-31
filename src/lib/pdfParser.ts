import {
  extractIndianStateFromAddress,
  pickRandomMessageIndex,
  resolveLanguageForState,
} from '@/lib/stateLanguage';
import type {
  CropBox,
  MeeshoCropMode,
  ParsedLabelPage,
  PaymentType,
  Platform,
  SkuLineItem,
  TextItemBox,
} from '@/types/label';

export type AnalyzedPageGeometry = Omit<
  ParsedLabelPage,
  'id' | 'fileId' | 'fileName' | 'pageIndex' | 'messageIndex' | 'language'
> & { state: string | null };

interface TextRow {
  y: number;
  items: TextItemBox[];
}

interface ColumnAnchor {
  key: 'sku' | 'size' | 'qty' | 'color' | 'orderNo';
  item: TextItemBox;
}

const PAGE_CLAMP_MARGIN = 8;
const COURIER_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\be-?kart\s+logistics\b/i, label: 'E-Kart Logistics' },
  { pattern: /\bshadowfax\b/i, label: 'Shadowfax' },
  { pattern: /\bdelhivery\b/i, label: 'Delhivery' },
  { pattern: /\bvalmo\b/i, label: 'Valmo' },
  { pattern: /\bxpress\s*bees\b/i, label: 'Xpress Bees' },
  { pattern: /\becom\s+express\b/i, label: 'Ecom Express' },
  { pattern: /\bblue\s*dart\b/i, label: 'Blue Dart' },
  { pattern: /\bdtdc\b/i, label: 'DTDC' },
];

const MEESHO_DISCLAIMER_PATTERN =
  /includes\s+discounts?\s+for\s+your\s+city|tax\s+is\s+not\s+payable\s+on\s+reverse\s+charge|online\s+payments\s*\(as\s+applicable\)/i;
const MEESHO_TAX_HEADER_PATTERN = /tax\s*invoice|original\s+for\s+recipient/i;
const FLIPKART_STOP_PATTERN =
  /fmpc|use\s+transparent\s+packaging|not\s+for\s+resale|printed\s+at/i;
const FLIPKART_SECTION_STOP_PATTERN = /\bsold\s+by\b|\bsku\s*id\b/i;
const FLIPKART_SIDEBAR_STOP_PATTERN = /\bgstin\b|\bhbd\b|\bcpd\b/i;

function clamp(value: number, min: number, max: number): number {
  if (min > max) return min;
  return Math.min(Math.max(value, min), max);
}

function getNonEmptyItems(items: TextItemBox[]): TextItemBox[] {
  return items.filter((item) => item.str.trim().length > 0);
}

function joinNormalized(items: TextItemBox[]): string {
  return items
    .map((item) => item.str.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function joinSkuFragments(items: TextItemBox[]): string {
  const sorted = [...items].sort((a, b) => a.x - b.x);
  let result = '';
  let prevRight: number | null = null;

  for (const item of sorted) {
    const text = item.str.trim();
    if (!text) continue;
    if (prevRight === null) {
      result = text;
    } else {
      const gap = item.x - prevRight;
      result += gap < 1.5 ? text : ` ${text}`;
    }
    prevRight = item.x + Math.max(0, item.width);
  }

  return result.trim();
}

function groupItemsIntoRows(items: TextItemBox[], tolerance = 4): TextRow[] {
  const sorted = [...items].sort((a, b) => {
    const dy = b.y - a.y;
    return Math.abs(dy) > 0.01 ? dy : a.x - b.x;
  });

  const rows: TextRow[] = [];
  for (const item of sorted) {
    const last = rows[rows.length - 1];
    if (last && Math.abs(last.y - item.y) <= tolerance) {
      last.items.push(item);
    } else {
      rows.push({ y: item.y, items: [item] });
    }
  }

  for (const row of rows) {
    row.items.sort((a, b) => a.x - b.x);
  }

  return rows;
}

function buildClampedCropBox(
  rawLeft: number,
  rawBottom: number,
  rawRight: number,
  rawTop: number,
  pageWidth: number,
  pageHeight: number
): CropBox {
  const maxX = Math.max(PAGE_CLAMP_MARGIN, pageWidth - PAGE_CLAMP_MARGIN);
  const maxY = Math.max(PAGE_CLAMP_MARGIN, pageHeight - PAGE_CLAMP_MARGIN);
  const xLeft = clamp(rawLeft, PAGE_CLAMP_MARGIN, maxX);
  const xRight = clamp(rawRight, PAGE_CLAMP_MARGIN, maxX);
  const yBottom = clamp(rawBottom, PAGE_CLAMP_MARGIN, maxY);
  const yTop = clamp(rawTop, PAGE_CLAMP_MARGIN, maxY);

  if (xRight <= xLeft || yTop <= yBottom) {
    return { x: 0, y: 0, width: pageWidth, height: pageHeight };
  }

  return {
    x: xLeft,
    y: yBottom,
    width: xRight - xLeft,
    height: yTop - yBottom,
  };
}

function detectCourier(text: string): string | null {
  for (const entry of COURIER_PATTERNS) {
    if (entry.pattern.test(text)) {
      return entry.label;
    }
  }
  return null;
}

function detectPaymentType(text: string): PaymentType {
  if (/\bprepaid\b|do\s+not\s+collect\s+cash/i.test(text)) {
    return 'prepaid';
  }
  if (/\bcod\b|cash\s+on\s+delivery|check\s+the\s+payable\s+amount/i.test(text)) {
    return 'cod';
  }
  return 'unknown';
}

function summarizeSkus(skus: SkuLineItem[]): { totalQty: number; isMultiSku: boolean } {
  const totalQty = skus.reduce((sum, item) => sum + item.qty, 0);
  const distinct = new Set(
    skus.map((item) => item.sku.trim().toLowerCase()).filter(Boolean)
  );
  return { totalQty, isMultiSku: distinct.size > 1 };
}

function fullPageFallback(
  platform: Platform,
  pageWidth: number,
  pageHeight: number
): AnalyzedPageGeometry {
  return {
    platform,
    cropBox: { x: 0, y: 0, width: pageWidth, height: pageHeight },
    pageWidth,
    pageHeight,
    skus: [],
    totalQty: 0,
    isMultiSku: false,
    state: null,
    courier: null,
    paymentType: 'unknown',
    orderId: null,
  };
}

/**
 * Detects whether a PDF page belongs to Meesho, Flipkart, or an unknown layout
 * from its extracted text items. Checks Flipkart markers first because Flipkart
 * shipping labels also contain "Customer address" and "Tax Invoice".
 */
export function detectPlatform(items: TextItemBox[]): Platform {
  const fullText = joinNormalized(getNonEmptyItems(items)).toLowerCase();
  if (!fullText) return 'unknown';

  const isFlipkart =
    (fullText.includes('ordered through') && fullText.includes('flipkart')) ||
    fullText.includes('e-kart logistics') ||
    (fullText.includes('sku id') && fullText.includes('not for resale'));
  if (isFlipkart) {
    return 'flipkart';
  }

  const isMeesho =
    fullText.includes('customer address') &&
    (fullText.includes('product details') ||
      fullText.includes('tax invoice') ||
      fullText.includes('original for recipient') ||
      fullText.includes('valmo') ||
      fullText.includes('shadowfax') ||
      fullText.includes('delhivery') ||
      fullText.includes('xpress bees') ||
      fullText.includes('xpressbees'));
  if (isMeesho) {
    return 'meesho';
  }

  return 'unknown';
}

function matchMeeshoColumnKey(text: string): ColumnAnchor['key'] | null {
  const normalized = text.trim();
  if (/^sku$/i.test(normalized) || (/^sku\b/i.test(normalized) && !/^sku\s*id\b/i.test(normalized))) {
    return 'sku';
  }
  if (/^size\b/i.test(normalized)) return 'size';
  if (/^(qty|quantity)\b/i.test(normalized)) return 'qty';
  if (/^(color|colour)\b/i.test(normalized)) return 'color';
  if (/^order\s*no\.?\b/i.test(normalized)) return 'orderNo';
  return null;
}

function extractMeeshoOrderToken(text: string): string | null {
  const match = text.match(/\b([A-Z0-9]+_[A-Z0-9_]+|\d{6,}[A-Z0-9_-]*)\b/i);
  return match ? match[1] : null;
}

function extractMeeshoSkus(
  items: TextItemBox[],
  productDetailsY: number | null,
  taxInvoiceY: number | null
): { skus: SkuLineItem[]; tableOrderId: string | null } {
  const candidates = items.filter((item) => {
    if (productDetailsY !== null && item.y > productDetailsY + 2) return false;
    if (taxInvoiceY !== null && item.y < taxInvoiceY) return false;
    return matchMeeshoColumnKey(item.str) === 'sku';
  });

  if (candidates.length === 0) {
    return { skus: [], tableOrderId: null };
  }

  // Pick the highest matching SKU header inside the Product Details section.
  const skuHeader = [...candidates].sort((a, b) => b.y - a.y)[0];
  const headerItems = items
    .filter((item) => Math.abs(item.y - skuHeader.y) <= 6)
    .sort((a, b) => a.x - b.x);

  const columns: ColumnAnchor[] = [];
  const seenKeys = new Set<ColumnAnchor['key']>();
  for (const item of headerItems) {
    const key = matchMeeshoColumnKey(item.str);
    if (key && !seenKeys.has(key)) {
      seenKeys.add(key);
      columns.push({ key, item });
    }
  }
  columns.sort((a, b) => a.item.x - b.item.x);

  if (!seenKeys.has('sku')) {
    return { skus: [], tableOrderId: null };
  }

  // Partition X-space between adjacent header columns using safe midpoints.
  const splitPoints: number[] = [];
  for (let i = 0; i < columns.length - 1; i++) {
    const curr = columns[i].item;
    const next = columns[i + 1].item;
    const mid = (curr.x + curr.width + next.x) / 2;
    splitPoints.push(Math.max(curr.x + 1, Math.min(next.x - 6, mid)));
  }

  const resolveColumn = (x: number): ColumnAnchor['key'] => {
    for (let i = 0; i < splitPoints.length; i++) {
      if (x < splitPoints[i]) return columns[i].key;
    }
    return columns[columns.length - 1].key;
  };

  const headerMinY = Math.min(...headerItems.map((i) => i.y));
  const dataItems = items.filter((item) => {
    if (item.y >= headerMinY - 2) return false;
    if (taxInvoiceY !== null && item.y <= taxInvoiceY + 1) return false;
    return true;
  });

  const rows = groupItemsIntoRows(dataItems, 4);
  const skus: SkuLineItem[] = [];
  let tableOrderId: string | null = null;
  let lastRowY: number | null = null;
  let lastRowHadOtherCol = false;

  for (const row of rows) {
    const rowText = joinNormalized(row.items);
    if (MEESHO_TAX_HEADER_PATTERN.test(rowText)) {
      break;
    }

    const buckets: Record<ColumnAnchor['key'], TextItemBox[]> = {
      sku: [],
      size: [],
      qty: [],
      color: [],
      orderNo: [],
    };
    for (const item of row.items) {
      buckets[resolveColumn(item.x)].push(item);
    }

    if (buckets.orderNo.length > 0 && !tableOrderId) {
      tableOrderId = extractMeeshoOrderToken(joinNormalized(buckets.orderNo));
    }

    if (buckets.sku.length === 0) continue;

    const skuText = joinSkuFragments(buckets.sku);
    if (!skuText || /^(sku|product\s+details|total)$/i.test(skuText)) continue;

    const hasOtherCol =
      buckets.size.length > 0 ||
      buckets.qty.length > 0 ||
      buckets.color.length > 0 ||
      buckets.orderNo.length > 0;

    if (
      !hasOtherCol &&
      skus.length > 0 &&
      lastRowHadOtherCol &&
      lastRowY !== null &&
      lastRowY - row.y <= 14
    ) {
      skus[skus.length - 1].sku += skuText;
      lastRowY = row.y;
      continue;
    }

    const qtyMatch = joinNormalized(buckets.qty).match(/\d+/);
    const parsedQty = qtyMatch ? Number.parseInt(qtyMatch[0], 10) : 1;
    const qty = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1;

    skus.push({ sku: skuText, qty });
    lastRowY = row.y;
    lastRowHadOtherCol = hasOtherCol;
  }

  return { skus, tableOrderId };
}

function extractMeeshoState(items: TextItemBox[], pageWidth: number): string | null {
  const leftRows = groupItemsIntoRows(
    items.filter((item) => item.x < pageWidth * 0.52),
    4
  );
  const customerAddrRows = leftRows.filter((row) =>
    /customer\s+address/i.test(joinNormalized(row.items))
  );

  if (customerAddrRows.length > 0) {
    const addrTopY = Math.max(
      ...customerAddrRows.flatMap((row) => row.items.map((item) => item.y))
    );
    const undeliveredRows = leftRows.filter(
      (row) => row.y < addrTopY && /if\s+undelivered/i.test(joinNormalized(row.items))
    );
    const undeliveredY =
      undeliveredRows.length > 0
        ? Math.max(...undeliveredRows.flatMap((row) => row.items.map((item) => item.y)))
        : null;

    const addrItems = items
      .filter(
        (item) =>
          item.x < pageWidth * 0.48 &&
          item.y <= addrTopY + 2 &&
          (undeliveredY === null || item.y > undeliveredY + 2)
      )
      .sort((a, b) => (Math.abs(b.y - a.y) > 4 ? b.y - a.y : a.x - b.x));

    const fromAddr = extractIndianStateFromAddress(joinNormalized(addrItems));
    if (fromAddr) return fromAddr;
  }

  const allRows = groupItemsIntoRows(items, 4);
  for (const row of allRows) {
    const rowText = joinNormalized(row.items);
    const matchIndex = rowText.search(/place\s+of\s+supply/i);
    if (matchIndex === -1) continue;
    const fromSupply = extractIndianStateFromAddress(rowText.slice(matchIndex));
    if (fromSupply) return fromSupply;
  }

  return null;
}

function extractMeeshoOrderIdFallback(items: TextItemBox[]): string | null {
  const rows = groupItemsIntoRows(items, 4);
  for (const row of rows) {
    const rowText = joinNormalized(row.items);
    const matchIndex = rowText.search(/purchase\s+order\s+no\.?|order\s+no\.?/i);
    if (matchIndex === -1) continue;
    const stripped = rowText
      .slice(matchIndex)
      .replace(/^(purchase\s+)?order\s+no\.?\s*:?\s*/i, '');
    const token = extractMeeshoOrderToken(stripped);
    if (token) return token;
  }
  return null;
}

function analyzeMeeshoPage(
  items: TextItemBox[],
  pageWidth: number,
  pageHeight: number,
  meeshoMode: MeeshoCropMode
): AnalyzedPageGeometry {
  const rows = groupItemsIntoRows(items, 4);

  const productDetailsRows = rows.filter((row) =>
    /product\s+details/i.test(joinNormalized(row.items))
  );
  const productDetailsY =
    productDetailsRows.length > 0
      ? Math.max(...productDetailsRows.flatMap((row) => row.items.map((item) => item.y)))
      : null;

  const taxHeaderRows = rows.filter(
    (row) =>
      MEESHO_TAX_HEADER_PATTERN.test(joinNormalized(row.items)) &&
      (productDetailsY === null || row.y < productDetailsY)
  );
  const taxHeaderTop =
    taxHeaderRows.length > 0
      ? Math.max(
          ...taxHeaderRows.flatMap((row) => row.items.map((item) => item.y + item.height))
        )
      : null;

  const { skus, tableOrderId } = extractMeeshoSkus(items, productDetailsY, taxHeaderTop);
  const { totalQty, isMultiSku } = summarizeSkus(skus);

  const rawTop = Math.max(...items.map((item) => item.y + item.height)) + 14;
  let rawBottom: number;

  if (meeshoMode === 'label-only') {
    if (taxHeaderTop !== null) {
      const skuRowBaselines = items
        .filter(
          (item) =>
            item.y > taxHeaderTop + 1 &&
            (productDetailsY === null || item.y < productDetailsY)
        )
        .map((item) => item.y);
      const lowestSkuY = skuRowBaselines.length > 0 ? Math.min(...skuRowBaselines) : null;
      const desiredBottom = taxHeaderTop + 8;
      rawBottom =
        lowestSkuY !== null && desiredBottom >= lowestSkuY
          ? Math.max(taxHeaderTop + 1, lowestSkuY - 2)
          : desiredBottom;
    } else {
      rawBottom = pageHeight * 0.52;
    }
  } else {
    const disclaimerRows = rows.filter((row) =>
      MEESHO_DISCLAIMER_PATTERN.test(joinNormalized(row.items))
    );
    rawBottom =
      disclaimerRows.length > 0
        ? Math.min(...disclaimerRows.flatMap((row) => row.items.map((item) => item.y))) - 12
        : pageHeight * 0.27;
  }

  const maxY = Math.max(PAGE_CLAMP_MARGIN, pageHeight - PAGE_CLAMP_MARGIN);
  const clampedBottom = clamp(rawBottom, PAGE_CLAMP_MARGIN, maxY);
  const filteredBoundItems =
    meeshoMode === 'label-only'
      ? items.filter((item) => item.y >= clampedBottom - 2)
      : items;
  const boundItems = filteredBoundItems.length > 0 ? filteredBoundItems : items;

  const rawLeft = Math.min(...boundItems.map((item) => item.x)) - 14;
  const rawRight = Math.max(...boundItems.map((item) => item.x + item.width)) + 14;
  const cropBox = buildClampedCropBox(rawLeft, rawBottom, rawRight, rawTop, pageWidth, pageHeight);

  const state = extractMeeshoState(items, pageWidth);

  const topHalfText = joinNormalized(
    productDetailsY !== null ? items.filter((item) => item.y >= productDetailsY) : items
  );
  const courier = detectCourier(topHalfText) ?? detectCourier(joinNormalized(items));
  const paymentType = detectPaymentType(topHalfText);
  const orderId = tableOrderId ?? extractMeeshoOrderIdFallback(items);

  return {
    platform: 'meesho',
    cropBox,
    pageWidth,
    pageHeight,
    skus,
    totalQty,
    isMultiSku,
    state,
    courier,
    paymentType,
    orderId,
  };
}

function parseFlipkartSkuRow(
  row: TextRow,
  qtyHeaderX: number | null
): SkuLineItem | null {
  const rowText = joinNormalized(row.items);
  if (!rowText || !rowText.includes('|')) {
    return null;
  }

  const segments = rowText
    .split('|')
    .map((segment) => segment.trim())
    .filter(Boolean);
  if (segments.length === 0) return null;

  if (segments.length >= 2 && /^\d{1,2}$/.test(segments[0])) {
    segments.shift();
  }

  const sku = segments[0].replace(/^\d{1,2}\s+/, '').trim();
  if (!sku || /^(sku\s*id|description|qty)$/i.test(sku)) {
    return null;
  }

  const qtyColItem =
    qtyHeaderX !== null
      ? [...row.items]
          .reverse()
          .find((item) => item.x >= qtyHeaderX - 16 && /^\d+$/.test(item.str.trim()))
      : undefined;

  let qty = 1;
  const lastSeg = segments.length >= 2 ? segments[segments.length - 1] : null;
  if (qtyColItem) {
    qty = Number.parseInt(qtyColItem.str.trim(), 10);
  } else if (lastSeg !== null && /^\d+$/.test(lastSeg)) {
    qty = Number.parseInt(lastSeg, 10);
  } else if (lastSeg !== null) {
    const trailingMatch = lastSeg.match(/\s(\d+)$/);
    if (trailingMatch) {
      qty = Number.parseInt(trailingMatch[1], 10);
    }
  }

  return {
    sku,
    qty: Number.isFinite(qty) && qty > 0 ? qty : 1,
  };
}

function extractFlipkartSkus(labelItems: TextItemBox[]): SkuLineItem[] {
  const skuHeader = labelItems.find((item) => /sku\s*id/i.test(item.str));
  if (!skuHeader) return [];

  const qtyHeader = labelItems.find(
    (item) => Math.abs(item.y - skuHeader.y) <= 6 && /^(qty|quantity)\b/i.test(item.str.trim())
  );
  const qtyHeaderX = qtyHeader ? qtyHeader.x : null;

  const belowHeader = labelItems.filter((item) => item.y < skuHeader.y - 3);
  const rows = groupItemsIntoRows(belowHeader, 4);
  const skus: SkuLineItem[] = [];

  for (const row of rows) {
    const rowText = joinNormalized(row.items);
    if (FLIPKART_STOP_PATTERN.test(rowText)) {
      break;
    }
    const parsed = parseFlipkartSkuRow(row, qtyHeaderX);
    if (parsed) {
      skus.push(parsed);
    }
  }

  return skus;
}

function extractFlipkartState(
  labelItems: TextItemBox[],
  allItems: TextItemBox[]
): string | null {
  const addrHeader = labelItems.find((item) =>
    /shipping\s*\/?\s*customer\s+address/i.test(item.str)
  );
  if (addrHeader) {
    const sectionStopItems = labelItems.filter(
      (item) => item.y < addrHeader.y && FLIPKART_SECTION_STOP_PATTERN.test(item.str)
    );
    const sectionStopY =
      sectionStopItems.length > 0
        ? Math.max(...sectionStopItems.map((item) => item.y))
        : -Infinity;

    const minAddrColX = addrHeader.x - 16;
    let maxAddrColX = Infinity;
    let sameColStopY = -Infinity;

    const sidebarCandidates = labelItems.filter(
      (item) =>
        item.y <= addrHeader.y + 2 &&
        item.y > sectionStopY &&
        FLIPKART_SIDEBAR_STOP_PATTERN.test(item.str)
    );
    for (const item of sidebarCandidates) {
      if (item.x > addrHeader.x + 24) {
        maxAddrColX = Math.min(maxAddrColX, item.x - 2);
      } else if (item.x >= minAddrColX && item.y < addrHeader.y) {
        sameColStopY = Math.max(sameColStopY, item.y);
      }
    }

    const stopY = Math.max(sectionStopY, sameColStopY);
    const addrItems = labelItems
      .filter(
        (item) =>
          item.y <= addrHeader.y + 2 &&
          item.y > stopY + 1 &&
          item.x >= minAddrColX &&
          item.x < maxAddrColX
      )
      .sort((a, b) => (Math.abs(b.y - a.y) > 4 ? b.y - a.y : a.x - b.x));
    const fromLabelAddr = extractIndianStateFromAddress(joinNormalized(addrItems));
    if (fromLabelAddr) return fromLabelAddr;
  }

  const invoiceShippingHeaders = allItems.filter((item) =>
    /shipping\s+address/i.test(item.str)
  );
  for (const header of invoiceShippingHeaders) {
    const block = allItems
      .filter(
        (item) =>
          item.y <= header.y + 2 &&
          item.y >= header.y - 60 &&
          item.x >= header.x - 10
      )
      .sort((a, b) => (Math.abs(b.y - a.y) > 4 ? b.y - a.y : a.x - b.x));
    const fromInvoiceShipping = extractIndianStateFromAddress(joinNormalized(block));
    if (fromInvoiceShipping) return fromInvoiceShipping;
  }

  return null;
}

function analyzeFlipkartPage(
  items: TextItemBox[],
  pageWidth: number,
  pageHeight: number
): AnalyzedPageGeometry {
  const rows = groupItemsIntoRows(items, 4);
  const taxCandidates = rows
    .filter((row) => /\btax\s+invoice\b/i.test(joinNormalized(row.items)))
    .map((row) => row.y);
  const lowerTaxCandidates = taxCandidates.filter((y) => y < pageHeight * 0.65);
  const effectiveTax = lowerTaxCandidates.length > 0 ? lowerTaxCandidates : taxCandidates;
  const taxInvoiceY =
    effectiveTax.length > 0 ? Math.max(...effectiveTax) : pageHeight * 0.44;

  const labelItems = items.filter((item) => item.y > taxInvoiceY + 2);
  if (labelItems.length === 0) {
    return fullPageFallback('flipkart', pageWidth, pageHeight);
  }

  const rawTop = Math.max(...labelItems.map((item) => item.y + item.height)) + 14;
  const footerLineItems = labelItems.filter((item) =>
    /not\s+for\s+resale|printed\s+at/i.test(item.str)
  );
  const rawBottom =
    footerLineItems.length > 0
      ? Math.min(...footerLineItems.map((item) => item.y)) - 10
      : taxInvoiceY + 12;

  const rawLeft = Math.min(...labelItems.map((item) => item.x)) - 14;
  const rawRight = Math.max(...labelItems.map((item) => item.x + item.width)) + 14;
  const cropBox = buildClampedCropBox(rawLeft, rawBottom, rawRight, rawTop, pageWidth, pageHeight);

  const skus = extractFlipkartSkus(labelItems);
  const { totalQty, isMultiSku } = summarizeSkus(skus);
  const state = extractFlipkartState(labelItems, items);

  const labelText = joinNormalized(labelItems);
  const fullText = joinNormalized(items);
  const courier =
    detectCourier(labelText) ??
    (/\bflipkart\b/i.test(labelText) ? 'Flipkart' : detectCourier(fullText));
  const paymentType = detectPaymentType(labelText);

  const orderMatch = labelText.match(/\b(OD\d+)\b/) ?? fullText.match(/\b(OD\d+)\b/);
  const orderId = orderMatch ? orderMatch[1] : null;

  return {
    platform: 'flipkart',
    cropBox,
    pageWidth,
    pageHeight,
    skus,
    totalQty,
    isMultiSku,
    state,
    courier,
    paymentType,
    orderId,
  };
}

/**
 * Pure geometry analyzer and field extractor for a single PDF page.
 * Operates in standard PDF bottom-left coordinates (y = 0 at bottom).
 */
export function analyzePageGeometry(
  items: TextItemBox[],
  pageWidth: number,
  pageHeight: number,
  meeshoMode: MeeshoCropMode
): AnalyzedPageGeometry {
  const cleanItems = getNonEmptyItems(items);
  if (cleanItems.length === 0) {
    return fullPageFallback('unknown', pageWidth, pageHeight);
  }

  const platform = detectPlatform(cleanItems);
  if (platform === 'meesho') {
    return analyzeMeeshoPage(cleanItems, pageWidth, pageHeight, meeshoMode);
  }
  if (platform === 'flipkart') {
    return analyzeFlipkartPage(cleanItems, pageWidth, pageHeight);
  }

  return fullPageFallback('unknown', pageWidth, pageHeight);
}

/**
 * Parses a PDF file buffer in the browser using `pdfjs-dist` and returns
 * structured metadata and crop coordinates for every page.
 */
export async function parsePdfFile(
  buffer: ArrayBuffer,
  fileName: string,
  fileId: string,
  meeshoMode: MeeshoCropMode
): Promise<ParsedLabelPage[]> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  // Copy buffer so pdfjs worker transfer never detaches the caller's bytes.
  const dataCopy = new Uint8Array(buffer.slice(0));
  const loadingTask = pdfjsLib.getDocument({ data: dataCopy });
  const pdf = await loadingTask.promise;

  try {
    const pages: ParsedLabelPage[] = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      try {
        const viewport = page.getViewport({ scale: 1 });
        const textContent = await page.getTextContent();
        const items: TextItemBox[] = [];

        for (const rawItem of textContent.items) {
          if (!('str' in rawItem)) continue;
          const transform = rawItem.transform;
          items.push({
            str: rawItem.str,
            x: transform[4],
            y: transform[5],
            width: rawItem.width,
            height: rawItem.height || 10,
          });
        }

        const pageIndex = pageNum - 1;
        const parsed = analyzePageGeometry(
          items,
          viewport.width,
          viewport.height,
          meeshoMode
        );
        const language = resolveLanguageForState(parsed.state);
        const messageIndex = pickRandomMessageIndex(language);

        pages.push({
          id: `${fileId}-p${pageIndex}`,
          fileId,
          fileName,
          pageIndex,
          ...parsed,
          language,
          messageIndex,
        });
      } finally {
        if (typeof page.cleanup === 'function') {
          page.cleanup();
        }
      }
    }

    return pages;
  } finally {
    if (typeof pdf.destroy === 'function') {
      await pdf.destroy();
    }
  }
}
