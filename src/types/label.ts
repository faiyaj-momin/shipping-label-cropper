export type Platform = 'meesho' | 'flipkart' | 'unknown';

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
  orderId: string | null;
}

export type MeeshoCropMode = 'label-invoice' | 'label-only';

export type SortMode = 'sku-asc' | 'sku-desc' | 'original';

export type FooterStyle = 'thermal-bw' | 'color';

export type FooterFontSize = 'sm' | 'md' | 'lg';

export interface CropSettings {
  meeshoMode: MeeshoCropMode;
  sortMode: SortMode;
  skuStampEnabled: boolean;
  footerEnabled: boolean;
  shopName: string;
  rating: number;
  showRating: boolean;
  footerStyle: FooterStyle;
  footerFontSize: FooterFontSize;
  languageMode: LanguageCode | 'auto';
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
