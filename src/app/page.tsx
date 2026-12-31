import { LabelCropperWorkspace } from '@/components/LabelCropperWorkspace';
import { SeoContentSection } from '@/components/SeoContentSection';
import { buildPageMetadata } from '@/lib/seo';

const PAGE_TITLE = 'Meesho & Flipkart 4×6 Thermal Label Cropper';
const PAGE_DESCRIPTION =
  'Auto-crop Meesho and Flipkart A4 shipping label PDFs into vector-sharp 4×6 thermal labels directly in your browser. Sort Multi-SKU orders first, stamp SKUs, and add regional rating footers in 12 Indian languages.';

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/',
  keywords: [
    'meesho label cropper',
    'flipkart label cropper',
    '4x6 thermal shipping label cropper',
    'crop a4 shipping label to 4x6',
    'multi sku label sorter',
    'ecommerce shipping label cropper india',
    'client side pdf label cropper',
  ],
});

const HOME_FEATURES = [
  '100% client-side PDF processing with zero server uploads',
  'Automatic Meesho and Flipkart platform detection and dynamic A4-to-4×6 cropping',
  'Vector-sharp barcode preservation at exact 288 × 432 pt (4×6 in) page dimensions',
  'Multi-SKU first sorting (A→Z or Z→A) with live SKU summary counts',
  'Optional bottom-left SKU and quantity stamp for rapid packing verification',
  'Regional thank-you and 5-star review footer in 12 Indian languages',
];

const HOME_STEPS = [
  {
    title: 'Drop Meesho or Flipkart PDFs',
    description:
      'Upload one or multiple downloaded A4 shipping label PDFs. Files are parsed locally inside your browser with zero uploads.',
  },
  {
    title: 'Choose Crop & Sort Settings',
    description:
      'Pick Label + Tax Invoice or Shipping Label Only for Meesho, enable Multi-SKU First sorting, and toggle the bottom-left SKU stamp.',
  },
  {
    title: 'Personalize Rating Footers',
    description:
      'Optionally add your shop name, star rating, and Auto by Customer State language mode to print localized thank-you cards.',
  },
  {
    title: 'Download or Print 4×6 PDF',
    description:
      'Export a single vector-sharp PDF (croplabel_<platform>_YYYY-MM-DD.pdf) formatted for 4×6 inch (100×150 mm) thermal printers at 100% scale.',
  },
];

const HOME_HIGHLIGHTS = [
  {
    title: 'Vector-Sharp Courier Barcodes',
    description:
      'Labels are embedded as clipped PDF vector pages instead of screenshots, keeping AWB barcodes crisp on 203 DPI and 300 DPI thermal printers.',
  },
  {
    title: 'Mixed-Batch Auto Detection',
    description:
      'Drop Meesho and Flipkart PDFs together in one queue. Each page detects its platform, courier, order ID, SKU list, and delivery state automatically.',
  },
  {
    title: 'Private by Architecture',
    description:
      'Buyer names, addresses, phone numbers, and GST invoices never leave your computer. Even the PDF.js worker runs locally from the app.',
  },
];

const HOME_FAQS = [
  {
    question: 'Are my customer shipping label PDFs uploaded to any server?',
    answer:
      'No. All PDF parsing, cropping, SKU sorting, and 4×6 PDF export run completely inside your browser memory using PDF.js and pdf-lib. Nothing is transmitted to a server.',
  },
  {
    question: 'Can I upload Meesho and Flipkart PDFs at the same time?',
    answer:
      'Yes. You can drop multiple PDFs from both marketplaces in one batch. CropLabel inspects each page individually to apply the right crop bounds and combine them into one sorted 4×6 thermal PDF.',
  },
  {
    question: 'Why does Multi-SKU sorting help packing speed?',
    answer:
      'Orders with multiple SKUs or quantities appear at the front of your print stack so packers handle complex picks first, followed by single-SKU orders grouped alphabetically for rapid batch packing.',
  },
  {
    question: 'Does cropping blur the AWB barcode or QR code?',
    answer:
      'No. The original PDF vector content is preserved inside a clipped 288 × 432 pt (4×6 in) page. Only the optional regional thank-you footer card is rendered as a crisp 300 DPI PNG.',
  },
];

export default function HomePage() {
  return (
    <>
      <LabelCropperWorkspace defaultPlatformHint="all" />
      <SeoContentSection
        howToHeading="How to Crop Meesho & Flipkart A4 Labels to 4×6 Thermal PDF"
        howToIntro="Turn mixed marketplace A4 PDF downloads into a clean, thermal-ready print stack in four quick steps—with zero sign-up and zero uploads."
        steps={HOME_STEPS}
        highlights={HOME_HIGHLIGHTS}
        faqs={HOME_FAQS}
        softwareAppJsonLd={{
          name: 'CropLabel — Meesho & Flipkart 4×6 Thermal Label Cropper',
          description: PAGE_DESCRIPTION,
          path: '/',
          featureList: HOME_FEATURES,
        }}
        relatedLinks={[
          {
            href: '/meesho-label-cropper',
            label: 'Meesho Label Cropper',
            description: 'Label + Tax Invoice vs Shipping Label Only modes & courier guide.',
          },
          {
            href: '/flipkart-label-cropper',
            label: 'Flipkart Label Cropper',
            description: 'E-Kart Logistics top label crop & IN-XX state-language footers.',
          },
          {
            href: '/thermal-4x6-guide',
            label: '4×6 Thermal Printer Guide',
            description: '100×150 mm setup, 203 DPI tips, Multi-SKU packing & rating inserts.',
          },
        ]}
      />
    </>
  );
}
