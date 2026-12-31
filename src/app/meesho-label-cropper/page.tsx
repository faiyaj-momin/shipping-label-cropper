import { LabelCropperWorkspace } from '@/components/LabelCropperWorkspace';
import { SeoContentSection } from '@/components/SeoContentSection';
import { buildPageMetadata } from '@/lib/seo';

const PAGE_TITLE = 'Meesho Label Cropper — A4 to 4×6 Thermal PDF Tool';
const PAGE_DESCRIPTION =
  'Free Meesho thermal label cropper for Valmo, Shadowfax, Delhivery, and Xpress Bees PDFs. Switch between Label + Tax Invoice and Shipping Label Only, sort Multi-SKU orders first, and add 12-language rating footers offline.';

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/meesho-label-cropper',
  keywords: [
    'meesho label cropper',
    'meesho 4x6 label cropper',
    'meesho shipping label only crop',
    'meesho label with tax invoice crop',
    'valmo shadowfax delhivery xpressbees label cropper',
    'meesho multi sku label sorter',
  ],
});

const MEESHO_FEATURES = [
  'Instant switching between Label + Tax Invoice and Shipping Label Only without re-uploading',
  'Dynamic crop bounds detection for Valmo, Shadowfax, Delhivery, and Xpress Bees labels',
  'Multi-SKU first sorting with SKU A→Z or Z→A grouping',
  'Bottom-left SKU and quantity margin stamp for fast pick-and-pack',
  '100% browser-based vector PDF cropping with localized 5-star review footers',
];

const MEESHO_STEPS = [
  {
    title: 'Download Meesho Manifest PDFs',
    description:
      'Export your pending order labels from the Meesho Supplier Panel as standard A4 PDF files.',
  },
  {
    title: 'Drop PDFs into the Workspace',
    description:
      'Upload one or multiple supplier batches. Each page detects courier metadata, SKUs, sizes, quantities, and buyer state locally.',
  },
  {
    title: 'Select Invoice or Label-Only Mode',
    description:
      'Toggle between Label + Tax Invoice and Shipping Label Only at any time—loaded PDFs re-crop automatically without re-uploading.',
  },
  {
    title: 'Sort & Print 4×6 Labels',
    description:
      'Keep Multi-SKU First enabled to pick multi-item parcels before singles, then download your dated croplabel_meesho PDF for thermal printing.',
  },
];

const MEESHO_HIGHLIGHTS = [
  {
    title: 'Label + Tax Invoice vs Shipping Label Only',
    description:
      'Choose Label + Tax Invoice to keep the tax invoice table below the SKU block, or switch to Shipping Label Only to remove the tax invoice cleanly and maximize barcode size on 4×6 rolls.',
  },
  {
    title: 'Works Across Meesho Courier Partners',
    description:
      'Dynamic text-anchor cropping detects labels from Valmo, Shadowfax, Delhivery, Xpress Bees, Ecom Express, Blue Dart, and DTDC instead of relying on brittle fixed pixel boxes.',
  },
  {
    title: 'Multi-SKU Sorting & Bottom Margin Stamp',
    description:
      'Multi-item Meesho orders bubble straight to the top of the PDF while single-SKU orders cluster alphabetically. The bottom-left SKU stamp prints SKU and qty right along the safe margin.',
  },
];

const MEESHO_FAQS = [
  {
    question: 'Do I have to re-upload my PDF when switching between Label + Tax Invoice and Shipping Label Only?',
    answer:
      'No. Original Meesho PDF buffers remain in local browser memory while you work, so toggling the Meesho Crop Mode automatically re-crops every loaded Meesho page in place.',
  },
  {
    question: 'Which Meesho courier formats are supported?',
    answer:
      'CropLabel dynamically reads PDF text anchors and recognizes Valmo, Shadowfax, Delhivery, Xpress Bees, Ecom Express, Blue Dart, and DTDC labels without breaking when layout heights vary slightly.',
  },
  {
    question: 'How does Meesho customer state detection work for regional footers?',
    answer:
      'It checks ISO IN-XX codes, Place of Supply lines, and full Indian state/UT names inside the label text to map each parcel to one of 12 Indian regional languages automatically.',
  },
  {
    question: 'Will my Meesho buyer details or order invoices be uploaded anywhere?',
    answer:
      'Never. Processing is 100% client-side in your browser, so buyer addresses, GST numbers, and order manifests never leave your device.',
  },
];

export default function MeeshoLabelCropperPage() {
  return (
    <>
      <LabelCropperWorkspace defaultPlatformHint="meesho" />
      <SeoContentSection
        howToHeading="How to Crop Meesho Shipping Labels to 4×6 Inches"
        howToIntro="Designed for Meesho suppliers handling daily dispatch stacks across Valmo, Shadowfax, Delhivery, and Xpress Bees—with one-click invoice toggling and Multi-SKU first ordering."
        steps={MEESHO_STEPS}
        highlights={MEESHO_HIGHLIGHTS}
        highlightsHeading="Tailored for Meesho Supplier Workflows"
        faqsHeading="Meesho Label Cropper FAQs"
        faqs={MEESHO_FAQS}
        softwareAppJsonLd={{
          name: 'Meesho Thermal Label Cropper',
          description: PAGE_DESCRIPTION,
          path: '/meesho-label-cropper',
          featureList: MEESHO_FEATURES,
        }}
        relatedLinks={[
          {
            href: '/',
            label: 'Combined Meesho & Flipkart Cropper',
            description: 'Process mixed marketplace label batches together in one PDF.',
          },
          {
            href: '/flipkart-label-cropper',
            label: 'Flipkart Label Cropper',
            description: 'Auto-crop E-Kart Logistics labels with IN-XX state footers.',
          },
          {
            href: '/thermal-4x6-guide',
            label: '4×6 Thermal Printer Guide',
            description: 'Configure 100×150 mm rolls, 203 DPI sharpness, and packing flow.',
          },
        ]}
      />
    </>
  );
}
