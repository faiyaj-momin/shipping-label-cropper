import type {
  MonumentStickerId,
  StickerCategory,
  StickerPresetId,
  TeddyStickerId,
} from '@/types/label';

export interface StickerCatalogItem {
  id: StickerPresetId;
  category: StickerCategory;
  title: string;
  badgeText: string;
  stateLabel?: string;
}

export const MONUMENT_CATALOG: StickerCatalogItem[] = [
  { id: 'taj-mahal', category: 'monument', title: 'Taj Mahal', stateLabel: 'Uttar Pradesh', badgeText: 'TAJ MAHAL · UP' },
  { id: 'victoria-memorial', category: 'monument', title: 'Victoria Memorial', stateLabel: 'West Bengal', badgeText: 'VICTORIA · WB' },
  { id: 'konark-sun-temple', category: 'monument', title: 'Konark Sun Temple', stateLabel: 'Odisha', badgeText: 'KONARK · OD' },
  { id: 'brihadeshwara', category: 'monument', title: 'Brihadeshwara Temple', stateLabel: 'Tamil Nadu', badgeText: 'THANJAVUR · TN' },
  { id: 'hampi-chariot', category: 'monument', title: 'Hampi Stone Chariot', stateLabel: 'Karnataka', badgeText: 'HAMPI · KA' },
  { id: 'hawa-mahal', category: 'monument', title: 'Hawa Mahal', stateLabel: 'Rajasthan', badgeText: 'HAWA MAHAL · RJ' },
  { id: 'gateway-india', category: 'monument', title: 'Gateway of India', stateLabel: 'Maharashtra', badgeText: 'GATEWAY · MH' },
  { id: 'charminar', category: 'monument', title: 'Charminar', stateLabel: 'Telangana / AP', badgeText: 'CHARMINAR · TS' },
  { id: 'kareng-ghar', category: 'monument', title: 'Kareng Ghar Palace', stateLabel: 'Assam', badgeText: 'KARENG GHAR · AS' },
  { id: 'rani-ki-vav', category: 'monument', title: 'Rani ki Vav', stateLabel: 'Gujarat', badgeText: 'RANI KI VAV · GJ' },
  { id: 'golden-temple', category: 'monument', title: 'Golden Temple', stateLabel: 'Punjab', badgeText: 'AMRITSAR · PB' },
  { id: 'sanchi-stupa', category: 'monument', title: 'Sanchi Stupa', stateLabel: 'Madhya Pradesh', badgeText: 'SANCHI · MP' },
  { id: 'nalanda', category: 'monument', title: 'Nalanda Mahavihara', stateLabel: 'Bihar', badgeText: 'NALANDA · BR' },
  { id: 'india-gate', category: 'monument', title: 'India Gate', stateLabel: 'Delhi / NCR', badgeText: 'INDIA GATE · DL' },
  { id: 'basilica-goa', category: 'monument', title: 'Basilica of Bom Jesus', stateLabel: 'Goa', badgeText: 'BOM JESUS · GA' },
  { id: 'bekal-fort', category: 'monument', title: 'Bekal Fort', stateLabel: 'Kerala', badgeText: 'BEKAL FORT · KL' },
  { id: 'baidyanath', category: 'monument', title: 'Baidyanath Dham', stateLabel: 'Jharkhand', badgeText: 'DEOGHAR · JH' },
  { id: 'ujjayanta-palace', category: 'monument', title: 'Ujjayanta Palace', stateLabel: 'Tripura', badgeText: 'UJJAYANTA · TR' },
];

export const TEDDY_CATALOG: StickerCatalogItem[] = [
  { id: 'teddy-heart', category: 'teddy', title: 'Heart Teddy', badgeText: 'HUGS & THANKS!' },
  { id: 'teddy-gift', category: 'teddy', title: 'Parcel Teddy', badgeText: 'SPECIAL PARCEL!' },
  { id: 'teddy-wave', category: 'teddy', title: 'Waving Teddy', badgeText: 'HELLO FRIEND!' },
  { id: 'teddy-namaste', category: 'teddy', title: 'Namaste Teddy', badgeText: 'NAMASTE!' },
  { id: 'teddy-star', category: 'teddy', title: '5-Star Teddy', badgeText: 'RATE 5★!' },
  { id: 'teddy-thumbsup', category: 'teddy', title: 'Super Teddy', badgeText: 'AWESOME BUY!' },
];

export const ALL_STICKER_CATALOG: StickerCatalogItem[] = [
  ...MONUMENT_CATALOG,
  ...TEDDY_CATALOG,
];

export const MONUMENT_ID_SET = new Set<MonumentStickerId>(
  MONUMENT_CATALOG.map((item) => item.id as MonumentStickerId)
);

export const TEDDY_ID_SET = new Set<TeddyStickerId>(
  TEDDY_CATALOG.map((item) => item.id as TeddyStickerId)
);

export function getStickerCatalogItem(id: StickerPresetId): StickerCatalogItem {
  return ALL_STICKER_CATALOG.find((item) => item.id === id) ?? MONUMENT_CATALOG[0];
}

// Detailed monochrome/duotone SVG artwork fragments inside viewBox="0 0 160 112"
// Tokens __DARK__, __LIGHT__, __ACCENT__ are replaced cleanly per Thermal B&W vs Color mode.
const ARTWORK_SVG_BODY: Record<StickerPresetId, string> = {
  'taj-mahal': `
    <rect x="14" y="96" width="132" height="10" rx="2" fill="__DARK__"/>
    <rect x="24" y="54" width="6" height="42" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.2"/>
    <polygon points="22,54 27,44 32,54" fill="__DARK__"/>
    <rect x="130" y="54" width="6" height="42" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.2"/>
    <polygon points="128,54 133,44 138,54" fill="__DARK__"/>
    <rect x="42" y="64" width="76" height="32" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <rect x="38" y="62" width="4" height="34" fill="__DARK__"/>
    <rect x="118" y="62" width="4" height="34" fill="__DARK__"/>
    <path d="M58 62 C58 34 80 22 80 18 C80 22 102 34 102 62 Z" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.5"/>
    <line x1="80" y1="8" x2="80" y2="18" stroke="__DARK__" stroke-width="2.4"/>
    <circle cx="80" cy="12" r="2.2" fill="__DARK__"/>
    <path d="M46 62 C46 50 56 50 56 62 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2"/>
    <path d="M104 62 C104 50 114 50 114 62 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2"/>
    <path d="M68 96 V76 C68 68 92 68 92 76 V96 Z" fill="__DARK__"/>
    <path d="M48 96 V82 C48 77 58 77 58 82 V96 Z" fill="__DARK__"/>
    <path d="M102 96 V82 C102 77 112 77 112 82 V96 Z" fill="__DARK__"/>
  `,
  'victoria-memorial': `
    <rect x="12" y="96" width="136" height="9" rx="2" fill="__DARK__"/>
    <rect x="20" y="72" width="120" height="24" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <rect x="20" y="60" width="16" height="12" fill="__ACCENT__" stroke="__DARK__" stroke-width="2"/>
    <path d="M22 60 C22 50 34 50 34 60 Z" fill="__DARK__"/>
    <rect x="124" y="60" width="16" height="12" fill="__ACCENT__" stroke="__DARK__" stroke-width="2"/>
    <path d="M126 60 C126 50 138 50 138 60 Z" fill="__DARK__"/>
    <rect x="54" y="54" width="52" height="42" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <path d="M60 54 C60 28 80 18 80 18 C80 18 100 28 100 54 Z" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.4"/>
    <line x1="80" y1="8" x2="80" y2="18" stroke="__DARK__" stroke-width="2.4"/>
    <path d="M70 96 V72 C70 64 90 64 90 72 V96 Z" fill="__DARK__"/>
    <path d="M38 96 V80 C38 76 48 76 48 80 V96 Z" fill="__DARK__"/>
    <path d="M112 96 V80 C112 76 122 76 122 80 V96 Z" fill="__DARK__"/>
  `,
  'konark-sun-temple': `
    <rect x="14" y="98" width="132" height="8" rx="2" fill="__DARK__"/>
    <path d="M30 98 L48 58 L72 22 L88 22 L112 58 L130 98 Z" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.4"/>
    <line x1="42" y1="74" x2="118" y2="74" stroke="__DARK__" stroke-width="2"/>
    <line x1="50" y1="56" x2="110" y2="56" stroke="__DARK__" stroke-width="2"/>
    <line x1="60" y1="40" x2="100" y2="40" stroke="__DARK__" stroke-width="2"/>
    <circle cx="80" cy="17" r="6" fill="__DARK__"/>
    <circle cx="48" cy="84" r="19" fill="__LIGHT__" stroke="__DARK__" stroke-width="3"/>
    <circle cx="48" cy="84" r="5" fill="__DARK__"/>
    <line x1="48" y1="65" x2="48" y2="103" stroke="__DARK__" stroke-width="2"/>
    <line x1="29" y1="84" x2="67" y2="84" stroke="__DARK__" stroke-width="2"/>
    <line x1="35" y1="71" x2="61" y2="97" stroke="__DARK__" stroke-width="1.8"/>
    <line x1="61" y1="71" x2="35" y2="97" stroke="__DARK__" stroke-width="1.8"/>
    <circle cx="112" cy="84" r="19" fill="__LIGHT__" stroke="__DARK__" stroke-width="3"/>
    <circle cx="112" cy="84" r="5" fill="__DARK__"/>
    <line x1="112" y1="65" x2="112" y2="103" stroke="__DARK__" stroke-width="2"/>
    <line x1="93" y1="84" x2="131" y2="84" stroke="__DARK__" stroke-width="2"/>
  `,
  brihadeshwara: `
    <rect x="16" y="96" width="128" height="9" rx="2" fill="__DARK__"/>
    <rect x="28" y="78" width="104" height="18" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <polygon points="36,78 44,64 116,64 124,78" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.2"/>
    <polygon points="46,64 54,50 106,50 114,64" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.2"/>
    <polygon points="56,50 64,36 96,36 104,50" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.2"/>
    <polygon points="66,36 73,22 87,22 94,36" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.2"/>
    <circle cx="80" cy="17" r="6.5" fill="__DARK__"/>
    <line x1="80" y1="7" x2="80" y2="14" stroke="__DARK__" stroke-width="2.4"/>
    <rect x="70" y="80" width="20" height="16" fill="__DARK__"/>
  `,
  'hampi-chariot': `
    <rect x="14" y="98" width="132" height="8" rx="2" fill="__DARK__"/>
    <rect x="34" y="74" width="92" height="16" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <rect x="44" y="42" width="72" height="32" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.4"/>
    <line x1="56" y1="42" x2="56" y2="74" stroke="__DARK__" stroke-width="2"/>
    <line x1="72" y1="42" x2="72" y2="74" stroke="__DARK__" stroke-width="2"/>
    <line x1="88" y1="42" x2="88" y2="74" stroke="__DARK__" stroke-width="2"/>
    <line x1="104" y1="42" x2="104" y2="74" stroke="__DARK__" stroke-width="2"/>
    <polygon points="48,42 64,20 96,20 112,42" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <ellipse cx="80" cy="16" rx="12" ry="6" fill="__DARK__"/>
    <circle cx="48" cy="88" r="14" fill="__LIGHT__" stroke="__DARK__" stroke-width="3"/>
    <circle cx="48" cy="88" r="4" fill="__DARK__"/>
    <circle cx="112" cy="88" r="14" fill="__LIGHT__" stroke="__DARK__" stroke-width="3"/>
    <circle cx="112" cy="88" r="4" fill="__DARK__"/>
  `,
  'hawa-mahal': `
    <rect x="16" y="96" width="128" height="9" rx="2" fill="__DARK__"/>
    <rect x="26" y="72" width="108" height="24" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.3"/>
    <rect x="34" y="50" width="92" height="22" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.3"/>
    <rect x="44" y="30" width="72" height="20" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.3"/>
    <path d="M58 30 C58 14 70 10 80 10 C90 10 102 14 102 30 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.3"/>
    <circle cx="40" cy="84" r="4" fill="__DARK__"/>
    <circle cx="60" cy="84" r="4" fill="__DARK__"/>
    <circle cx="80" cy="84" r="4" fill="__DARK__"/>
    <circle cx="100" cy="84" r="4" fill="__DARK__"/>
    <circle cx="120" cy="84" r="4" fill="__DARK__"/>
    <circle cx="48" cy="61" r="3.5" fill="__DARK__"/>
    <circle cx="64" cy="61" r="3.5" fill="__DARK__"/>
    <circle cx="80" cy="61" r="3.5" fill="__DARK__"/>
    <circle cx="96" cy="61" r="3.5" fill="__DARK__"/>
    <circle cx="112" cy="61" r="3.5" fill="__DARK__"/>
    <circle cx="64" cy="40" r="3" fill="__DARK__"/>
    <circle cx="80" cy="40" r="3" fill="__DARK__"/>
    <circle cx="96" cy="40" r="3" fill="__DARK__"/>
  `,
  'gateway-india': `
    <rect x="14" y="96" width="132" height="9" rx="2" fill="__DARK__"/>
    <rect x="24" y="34" width="112" height="62" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.5"/>
    <rect x="20" y="26" width="120" height="8" fill="__DARK__"/>
    <path d="M62 96 V58 C62 42 98 42 98 58 V96 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.5"/>
    <path d="M34 96 V68 C34 60 52 60 52 68 V96 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.2"/>
    <path d="M108 96 V68 C108 60 126 60 126 68 V96 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.2"/>
    <path d="M70 26 C70 14 90 14 90 26 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.2"/>
    <polygon points="34,26 40,14 46,26" fill="__DARK__"/>
    <polygon points="114,26 120,14 126,26" fill="__DARK__"/>
  `,
  charminar: `
    <rect x="16" y="96" width="128" height="9" rx="2" fill="__DARK__"/>
    <rect x="34" y="42" width="92" height="54" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <rect x="28" y="22" width="12" height="74" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.2"/>
    <path d="M27 22 C27 12 41 12 41 22 Z" fill="__DARK__"/>
    <rect x="120" y="22" width="12" height="74" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.2"/>
    <path d="M119 22 C119 12 133 12 133 22 Z" fill="__DARK__"/>
    <rect x="52" y="28" width="10" height="22" fill="__ACCENT__" stroke="__DARK__" stroke-width="2"/>
    <rect x="98" y="28" width="10" height="22" fill="__ACCENT__" stroke="__DARK__" stroke-width="2"/>
    <path d="M62 96 V62 C62 48 98 48 98 62 V96 Z" fill="__DARK__"/>
    <line x1="40" y1="44" x2="120" y2="44" stroke="__DARK__" stroke-width="2.4"/>
  `,
  'kareng-ghar': `
    <rect x="12" y="96" width="136" height="9" rx="2" fill="__DARK__"/>
    <rect x="22" y="72" width="116" height="24" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <rect x="34" y="50" width="92" height="22" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.4"/>
    <rect x="52" y="30" width="56" height="20" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.2"/>
    <path d="M48 30 Q80 12 112 30 Z" fill="__DARK__"/>
    <path d="M34 96 V80 C34 75 46 75 46 80 V96 Z" fill="__DARK__"/>
    <path d="M74 96 V80 C74 75 86 75 86 80 V96 Z" fill="__DARK__"/>
    <path d="M114 96 V80 C114 75 126 75 126 80 V96 Z" fill="__DARK__"/>
    <path d="M52 72 V58 C52 54 64 54 64 58 V72 Z" fill="__DARK__"/>
    <path d="M96 72 V58 C96 54 108 54 108 58 V72 Z" fill="__DARK__"/>
  `,
  'rani-ki-vav': `
    <rect x="14" y="96" width="132" height="9" rx="2" fill="__DARK__"/>
    <rect x="20" y="28" width="120" height="14" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.2"/>
    <rect x="30" y="42" width="100" height="16" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.2"/>
    <rect x="42" y="58" width="76" height="18" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.2"/>
    <rect x="56" y="76" width="48" height="20" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.2"/>
    <line x1="40" y1="28" x2="40" y2="58" stroke="__DARK__" stroke-width="2"/>
    <line x1="60" y1="28" x2="60" y2="76" stroke="__DARK__" stroke-width="2"/>
    <line x1="80" y1="28" x2="80" y2="96" stroke="__DARK__" stroke-width="2"/>
    <line x1="100" y1="28" x2="100" y2="76" stroke="__DARK__" stroke-width="2"/>
    <line x1="120" y1="28" x2="120" y2="58" stroke="__DARK__" stroke-width="2"/>
  `,
  'golden-temple': `
    <rect x="10" y="90" width="140" height="15" rx="2" fill="__ACCENT__" stroke="__DARK__" stroke-width="2"/>
    <line x1="22" y1="98" x2="138" y2="98" stroke="__DARK__" stroke-width="1.6" stroke-dasharray="6 4"/>
    <rect x="42" y="54" width="76" height="36" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <path d="M58 54 C58 32 80 20 80 18 C80 20 102 32 102 54 Z" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.5"/>
    <line x1="80" y1="8" x2="80" y2="18" stroke="__DARK__" stroke-width="2.4"/>
    <path d="M44 54 C44 44 56 44 56 54 Z" fill="__DARK__"/>
    <path d="M104 54 C104 44 116 44 116 54 Z" fill="__DARK__"/>
    <path d="M70 90 V70 C70 64 90 64 90 70 V90 Z" fill="__DARK__"/>
  `,
  'sanchi-stupa': `
    <rect x="14" y="96" width="132" height="9" rx="2" fill="__DARK__"/>
    <path d="M26 96 C26 42 54 28 80 28 C106 28 134 42 134 96 Z" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.5"/>
    <rect x="68" y="20" width="24" height="10" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.2"/>
    <line x1="80" y1="10" x2="80" y2="20" stroke="__DARK__" stroke-width="2.2"/>
    <line x1="72" y1="13" x2="88" y2="13" stroke="__DARK__" stroke-width="2"/>
    <rect x="62" y="56" width="4" height="40" fill="__DARK__"/>
    <rect x="94" y="56" width="4" height="40" fill="__DARK__"/>
    <rect x="54" y="54" width="52" height="5" rx="2" fill="__DARK__"/>
    <rect x="56" y="64" width="48" height="4" rx="2" fill="__DARK__"/>
  `,
  nalanda: `
    <rect x="14" y="96" width="132" height="9" rx="2" fill="__DARK__"/>
    <rect x="24" y="64" width="112" height="32" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.4"/>
    <rect x="40" y="34" width="32" height="30" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <polygon points="36,34 56,16 76,34" fill="__DARK__"/>
    <rect x="86" y="46" width="36" height="18" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.2"/>
    <path d="M34 96 V76 C34 71 46 71 46 76 V96 Z" fill="__DARK__"/>
    <path d="M56 96 V76 C56 71 68 71 68 76 V96 Z" fill="__DARK__"/>
    <path d="M78 96 V76 C78 71 90 71 90 76 V96 Z" fill="__DARK__"/>
    <path d="M100 96 V76 C100 71 112 71 112 76 V96 Z" fill="__DARK__"/>
  `,
  'india-gate': `
    <rect x="14" y="96" width="132" height="9" rx="2" fill="__DARK__"/>
    <rect x="36" y="32" width="88" height="64" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.5"/>
    <rect x="30" y="20" width="100" height="12" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <rect x="44" y="13" width="72" height="7" fill="__DARK__"/>
    <path d="M60 96 V56 C60 40 100 40 100 56 V96 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.5"/>
    <line x1="36" y1="42" x2="124" y2="42" stroke="__DARK__" stroke-width="2"/>
  `,
  'basilica-goa': `
    <rect x="16" y="96" width="128" height="9" rx="2" fill="__DARK__"/>
    <rect x="34" y="40" width="92" height="56" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <path d="M54 40 C54 20 80 14 80 14 C80 14 106 20 106 40 Z" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.4"/>
    <line x1="80" y1="6" x2="80" y2="16" stroke="__DARK__" stroke-width="2.5"/>
    <line x1="74" y1="10" x2="86" y2="10" stroke="__DARK__" stroke-width="2.5"/>
    <path d="M68 96 V70 C68 62 92 62 92 70 V96 Z" fill="__DARK__"/>
    <circle cx="80" cy="50" r="5" fill="__DARK__"/>
    <path d="M44 96 V76 C44 71 54 71 54 76 V96 Z" fill="__DARK__"/>
    <path d="M106 96 V76 C106 71 116 71 116 76 V96 Z" fill="__DARK__"/>
  `,
  'bekal-fort': `
    <path d="M10 98 Q45 92 80 98 T150 98 L150 106 L10 106 Z" fill="__DARK__"/>
    <path d="M24 96 L28 48 L66 48 L68 30 L108 30 L114 54 L136 54 L136 96 Z" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.5"/>
    <rect x="30" y="42" width="10" height="8" fill="__DARK__"/>
    <rect x="48" y="42" width="10" height="8" fill="__DARK__"/>
    <rect x="72" y="24" width="10" height="8" fill="__DARK__"/>
    <rect x="92" y="24" width="10" height="8" fill="__DARK__"/>
    <path d="M80 96 V72 C80 65 96 65 96 72 V96 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.2"/>
  `,
  baidyanath: `
    <rect x="16" y="96" width="128" height="9" rx="2" fill="__DARK__"/>
    <rect x="30" y="70" width="100" height="26" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <path d="M58 70 Q64 34 80 18 Q96 34 102 70 Z" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.4"/>
    <path d="M36 70 Q42 48 50 38 Q58 48 62 70 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2"/>
    <path d="M98 70 Q102 48 110 38 Q118 48 124 70 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2"/>
    <line x1="80" y1="6" x2="80" y2="18" stroke="__DARK__" stroke-width="2.4"/>
    <path d="M72 96 V78 C72 73 88 73 88 78 V96 Z" fill="__DARK__"/>
  `,
  'ujjayanta-palace': `
    <rect x="12" y="96" width="136" height="9" rx="2" fill="__DARK__"/>
    <rect x="20" y="64" width="120" height="32" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <path d="M62 64 C62 34 80 22 80 20 C80 22 98 34 98 64 Z" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.4"/>
    <path d="M32 64 C32 48 48 48 48 64 Z" fill="__ACCENT__" stroke="__DARK__" stroke-width="2"/>
    <path d="M112 64 C112 48 128 48 128 64 Z" fill="__ACCENT__" stroke="__DARK__" stroke-width="2"/>
    <line x1="80" y1="10" x2="80" y2="20" stroke="__DARK__" stroke-width="2.2"/>
    <path d="M70 96 V74 C70 68 90 68 90 74 V96 Z" fill="__DARK__"/>
  `,
  'teddy-heart': `
    <circle cx="54" cy="24" r="14" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="54" cy="24" r="7" fill="__DARK__"/>
    <circle cx="106" cy="24" r="14" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="106" cy="24" r="7" fill="__DARK__"/>
    <ellipse cx="80" cy="48" rx="34" ry="29" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <ellipse cx="80" cy="56" rx="15" ry="11" fill="__LIGHT__" stroke="__DARK__" stroke-width="2"/>
    <ellipse cx="80" cy="52" rx="5" ry="3.5" fill="__DARK__"/>
    <path d="M74 59 Q80 64 86 59" fill="none" stroke="__DARK__" stroke-width="2" stroke-linecap="round"/>
    <circle cx="66" cy="43" r="3.6" fill="__DARK__"/>
    <circle cx="94" cy="43" r="3.6" fill="__DARK__"/>
    <ellipse cx="80" cy="88" rx="30" ry="22" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <path d="M80 100 C60 88 64 68 80 78 C96 68 100 88 80 100 Z" fill="__DARK__"/>
    <ellipse cx="52" cy="86" rx="10" ry="8" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
    <ellipse cx="108" cy="86" rx="10" ry="8" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.4"/>
  `,
  'teddy-gift': `
    <circle cx="54" cy="22" r="13" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="54" cy="22" r="6" fill="__DARK__"/>
    <circle cx="106" cy="22" r="13" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="106" cy="22" r="6" fill="__DARK__"/>
    <ellipse cx="80" cy="45" rx="32" ry="27" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <ellipse cx="80" cy="53" rx="14" ry="10" fill="__LIGHT__" stroke="__DARK__" stroke-width="2"/>
    <ellipse cx="80" cy="49" rx="4.5" ry="3" fill="__DARK__"/>
    <circle cx="66" cy="40" r="3.5" fill="__DARK__"/>
    <circle cx="94" cy="40" r="3.5" fill="__DARK__"/>
    <rect x="52" y="68" width="56" height="38" rx="5" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.8"/>
    <line x1="80" y1="68" x2="80" y2="106" stroke="__DARK__" stroke-width="3.2"/>
    <line x1="52" y1="84" x2="108" y2="84" stroke="__DARK__" stroke-width="3.2"/>
    <ellipse cx="49" cy="86" rx="9" ry="7" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.4"/>
    <ellipse cx="111" cy="86" rx="9" ry="7" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.4"/>
  `,
  'teddy-wave': `
    <circle cx="54" cy="24" r="14" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="54" cy="24" r="7" fill="__DARK__"/>
    <circle cx="106" cy="24" r="14" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="106" cy="24" r="7" fill="__DARK__"/>
    <ellipse cx="80" cy="48" rx="33" ry="28" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <ellipse cx="80" cy="56" rx="15" ry="10" fill="__LIGHT__" stroke="__DARK__" stroke-width="2"/>
    <ellipse cx="80" cy="52" rx="4.5" ry="3" fill="__DARK__"/>
    <path d="M74 59 Q80 65 86 59" fill="none" stroke="__DARK__" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="66" cy="43" r="3.6" fill="__DARK__"/>
    <path d="M89 44 Q94 39 99 44" fill="none" stroke="__DARK__" stroke-width="2.5" stroke-linecap="round"/>
    <ellipse cx="80" cy="89" rx="28" ry="20" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <ellipse cx="80" cy="91" rx="14" ry="12" fill="__LIGHT__" stroke="__DARK__" stroke-width="1.8"/>
    <ellipse cx="118" cy="58" rx="11" ry="14" transform="rotate(-22 118 58)" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.6"/>
    <path d="M128 38 L135 32 M132 48 L140 46" stroke="__DARK__" stroke-width="2.2" stroke-linecap="round"/>
  `,
  'teddy-namaste': `
    <circle cx="54" cy="24" r="14" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="54" cy="24" r="7" fill="__DARK__"/>
    <circle cx="106" cy="24" r="14" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="106" cy="24" r="7" fill="__DARK__"/>
    <ellipse cx="80" cy="48" rx="33" ry="28" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <ellipse cx="80" cy="56" rx="14" ry="10" fill="__LIGHT__" stroke="__DARK__" stroke-width="2"/>
    <ellipse cx="80" cy="52" rx="4.5" ry="3" fill="__DARK__"/>
    <path d="M62 43 Q66 39 70 43 M90 43 Q94 39 98 43" fill="none" stroke="__DARK__" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="80" cy="89" rx="28" ry="20" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <path d="M80 68 L68 96 L80 96 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.5"/>
    <path d="M80 68 L92 96 L80 96 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.5"/>
  `,
  'teddy-star': `
    <circle cx="54" cy="24" r="13" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="54" cy="24" r="6" fill="__DARK__"/>
    <circle cx="106" cy="24" r="13" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="106" cy="24" r="6" fill="__DARK__"/>
    <ellipse cx="80" cy="47" rx="32" ry="27" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <ellipse cx="80" cy="55" rx="14" ry="10" fill="__LIGHT__" stroke="__DARK__" stroke-width="2"/>
    <ellipse cx="80" cy="51" rx="4.5" ry="3" fill="__DARK__"/>
    <circle cx="66" cy="42" r="3.5" fill="__DARK__"/>
    <circle cx="94" cy="42" r="3.5" fill="__DARK__"/>
    <ellipse cx="80" cy="89" rx="28" ry="20" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <polygon points="80,68 85,79 97,80 88,88 90,100 80,94 70,100 72,88 63,80 75,79" fill="__DARK__"/>
  `,
  'teddy-thumbsup': `
    <circle cx="52" cy="24" r="13" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="52" cy="24" r="6" fill="__DARK__"/>
    <circle cx="102" cy="24" r="13" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <circle cx="102" cy="24" r="6" fill="__DARK__"/>
    <ellipse cx="77" cy="47" rx="31" ry="27" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <ellipse cx="77" cy="55" rx="14" ry="10" fill="__LIGHT__" stroke="__DARK__" stroke-width="2"/>
    <ellipse cx="77" cy="51" rx="4.5" ry="3" fill="__DARK__"/>
    <circle cx="64" cy="42" r="3.5" fill="__DARK__"/>
    <circle cx="90" cy="42" r="3.5" fill="__DARK__"/>
    <ellipse cx="77" cy="89" rx="28" ry="20" fill="__ACCENT__" stroke="__DARK__" stroke-width="2.8"/>
    <path d="M114 82 L118 66 Q126 65 125 77 L136 77 Q140 77 139 92 Q138 98 131 98 L114 98 Z" fill="__LIGHT__" stroke="__DARK__" stroke-width="2.6"/>
  `,
};

export interface StickerSvgStyle {
  darkColor: string;
  lightColor: string;
  accentColor: string;
}

/**
 * Generates a self-contained WhatsApp die-cut style SVG data URL for any Monument
 * or Teddy Bear sticker preset.
 */
export function buildStickerSvgDataUrl(
  presetId: StickerPresetId,
  style: StickerSvgStyle = {
    darkColor: '#000000',
    lightColor: '#FFFFFF',
    accentColor: '#E5E7EB',
  }
): string {
  const item = getStickerCatalogItem(presetId);
  const rawBody = ARTWORK_SVG_BODY[presetId] ?? ARTWORK_SVG_BODY['taj-mahal'];
  const body = rawBody
    .replaceAll('__DARK__', style.darkColor)
    .replaceAll('__LIGHT__', style.lightColor)
    .replaceAll('__ACCENT__', style.accentColor);

  const safeBadge = item.badgeText
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 186 186" width="186" height="186">',
    `<rect x="4" y="4" width="178" height="178" rx="24" fill="${style.lightColor}" stroke="${style.darkColor}" stroke-width="4"/>`,
    '<g transform="translate(13 14)">',
    body,
    '</g>',
    `<rect x="14" y="144" width="158" height="28" rx="8" fill="${style.darkColor}"/>`,
    `<text x="93" y="162" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="13.5" font-weight="700" fill="${style.lightColor}">${safeBadge}</text>`,
    '</svg>',
  ].join('');

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
