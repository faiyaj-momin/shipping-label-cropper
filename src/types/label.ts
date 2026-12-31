export type Platform = 'meesho' | 'flipkart' | 'unknown';

export type PaymentType = 'cod' | 'prepaid' | 'unknown';

export type PaperSize = '4x6' | '4x4' | 'a4-4up';

export type StickerMode = 'auto-monument' | 'random-teddy' | 'preset' | 'custom';

export type StickerRenderStyle = 'dither' | 'ascii';

export type StickerSide = 'left' | 'right';

export type StickerCategory = 'monument' | 'teddy';

export type MonumentStickerId =
  | 'taj-mahal'
  | 'victoria-memorial'
  | 'konark-sun-temple'
  | 'brihadeshwara'
  | 'hampi-chariot'
  | 'hawa-mahal'
  | 'gateway-india'
  | 'charminar'
  | 'kareng-ghar'
  | 'rani-ki-vav'
  | 'golden-temple'
  | 'sanchi-stupa'
  | 'nalanda'
  | 'india-gate'
  | 'basilica-goa'
  | 'bekal-fort'
  | 'baidyanath'
  | 'ujjayanta-palace';

export type TeddyStickerId =
  | 'teddy-heart'
  | 'teddy-gift'
  | 'teddy-wave'
  | 'teddy-namaste'
  | 'teddy-star'
  | 'teddy-thumbsup';

export type StickerPresetId = MonumentStickerId | TeddyStickerId;

export type LanguageCode =
  | 'en'
  | 'bn'
  | 'hi'
  | 'ta'
  | 'te'
  | 'mr'
  | 'or'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'pa'
  | 'as';

export interface SkuLineItem {
  sku: string;
  qty: number;
}

export interface CropBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextItemBox {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ParsedLabelPage {
  id: string;
  fileId: string;
  fileName: string;
  pageIndex: number;
  platform: Platform;
  cropBox: CropBox;
  pageWidth: number;
  pageHeight: number;
  skus: SkuLineItem[];
  totalQty: number;
  isMultiSku: boolean;
  state: string | null;
  language: LanguageCode;
  messageIndex: number;
  courier: string | null;
  paymentType: PaymentType;
  orderId: string | null;
}

export type MeeshoCropMode = 'label-invoice' | 'label-only';

export type SortMode = 'sku-asc' | 'sku-desc' | 'courier-sku-asc' | 'original';

export type FooterStyle = 'thermal-bw' | 'color';

export type FooterFontSize = 'sm' | 'md' | 'lg';

export interface CropSettings {
  meeshoMode: MeeshoCropMode;
  paperSize: PaperSize;
  sortMode: SortMode;
  skuStampEnabled: boolean;
  qtyBadgeEnabled: boolean;
  includePicklistPage: boolean;
  footerEnabled: boolean;
  shopName: string;
  rating: number;
  showRating: boolean;
  footerStyle: FooterStyle;
  footerFontSize: FooterFontSize;
  languageMode: LanguageCode | 'auto';
  stickerEnabled: boolean;
  stickerMode: StickerMode;
  stickerPresetId: StickerPresetId;
  stickerCustomDataUrl: string | null;
  stickerRenderStyle: StickerRenderStyle;
  stickerThreshold: number;
  stickerSide: StickerSide;
  qrEnabled: boolean;
  qrInput: string;
  qrCaption: string;
  promoText: string;
}

export interface LanguagePack {
  label: string;
  fontFamily: string;
  googleFontFamily: string;
  thankYouTitle: string;
  closingLine: string;
  messages: string[];
}

export interface StateMessagesData {
  stateToLanguage: Record<string, LanguageCode>;
  languages: Record<LanguageCode, LanguagePack>;
}
