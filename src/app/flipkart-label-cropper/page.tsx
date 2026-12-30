import { LabelCropperWorkspace } from '@/components/LabelCropperWorkspace';
import { SeoContentSection } from '@/components/SeoContentSection';
import { buildPageMetadata } from '@/lib/seo';

const PAGE_TITLE = 'Flipkart Label Cropper — E-Kart 4×6 Thermal PDF Tool';
const PAGE_DESCRIPTION =
  'Crop Flipkart A4 shipping labels and E-Kart Logistics PDFs to vector-sharp 4×6 thermal format locally in your browser. Automatic IN-XX state-language rating footers, Multi-SKU sorting, and zero uploads.';

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/flipkart-label-cropper',
  keywords: [
    'flipkart label cropper',
    'flipkart 4x6 thermal label cropper',
    'e-kart logistics label crop',
    'flipkart shipping label pdf cropper',
    'crop flipkart a4 label online free',
    'flipkart seller label tool',
  ],
});

const FLIPKART_FEATURES = [
  'Centered top shipping label cropping tuned for E-Kart Logistics A4 PDFs',
  'Crops the centered top Shipping Label through Not for Resale / Printed at—keeping FMPC barcode, Sold By, and SKU ID table intact while removing the Tax Invoice below',
  'Automatic IN-XX state code extraction for 12-language thank-you footers',
  'Vector-sharp PDF embedding so barcodes stay scannable on 203 DPI thermal printers',
  'Multi-SKU priority sorting and bottom-left SKU margin stamps',
];

const FLIPKART_STEPS = [
  {
    title: 'Export Flipkart Seller Hub PDFs',
    description:
      'Download your ready-to-dispatch A4 shipping label PDFs from the Flipkart Seller Hub.',
  },
  {
    title: 'Drop E-Kart PDFs Locally',
    description:
      'Drag your Flipkart PDFs into the dropzone. Pages stay completely in your browser memory—no uploads or login needed.',
  },
  {
    title: 'Auto-Crop & State Detection',
    description:
      'Each page isolates the centered top E-Kart Logistics shipping label and reads IN-XX state codes to match the buyer’s regional language.',
  },
  {
    title: 'Export 4×6 Ready PDF',
    description:
      'Sort Multi-SKU orders first, add an optional shop rating footer, and download or print crisp 4×6 inch thermal labels.',
  },
];

const FLIPKART_HIGHLIGHTS = [
  {
    title: 'E-Kart Logistics Centered Top Label Crop',
    description:
      'Flipkart A4 PDFs place the centered Shipping Label in the upper half above the full-width Tax Invoice. Dynamic anchor detection crops down through Not for Resale and Printed at—keeping the FMPC barcode, Sold By details, and SKU ID table intact—while removing the Tax Invoice section below.',
  },
  {
    title: 'IN-XX State-Code Regional Footers',
    description:
      'Address blocks carrying ISO codes like IN-MH, IN-TN, IN-KA, IN-WB, or IN-GJ are resolved first—printing thank-you and 5-star review cards in Marathi, Tamil, Kannada, Bengali, Gujarati, and more.',
  },
  {
    title: 'Crisp Barcodes & SKU Visibility',
    description:
      'Vector PDF clipping preserves sharp tracking bars and HBD/CPD routing codes while the optional bottom-left margin stamp lists SKU and quantity right at packing height.',
  },
];

const FLIPKART_FAQS = [
  {
    question: 'Does it remove the Flipkart Tax Invoice section automatically?',
    answer:
      'Yes. Flipkart page parsing isolates content above the Tax Invoice heading and anchors the bottom edge just below Not for Resale / Printed at—keeping the centered E-Kart shipping label, FMPC barcode, Sold By, and SKU ID table intact while removing the full-width Tax Invoice section below.',
  },
  {
    question: 'How does it detect customer states on Flipkart labels?',
    answer:
      'It checks ISO IN-XX state codes first (such as IN-DL, IN-UP, IN-KL, IN-AP, and IN-TS), then Place of Supply clauses, and finally full Indian state or union territory names.',
  },
  {
    question: 'Can I keep a Flipkart rating footer in Thermal B&W mode?',
    answer:
      'Yes. Choose Thermal B&W for crisp pure black-and-white direct thermal output, or Color if you print on inkjet or laser sticker sheets.',
  },
  {
    question: 'What happens if I drop both Flipkart and Meesho PDFs on this page?',
    answer:
      'Mixed uploads work seamlessly. Every page runs auto-detection independently so Flipkart pages receive E-Kart top cropping while Meesho pages follow your selected Meesho Crop Mode.',
  },
];

export default function FlipkartLabelCropperPage() {
  return (
    <>
      <LabelCropperWorkspace defaultPlatformHint="flipkart" />
      <SeoContentSection
        howToHeading="How to Crop Flipkart E-Kart Labels to 4×6 Thermal Format"
        howToIntro="Cleanly isolate the centered top shipping label from Flipkart A4 PDFs, group multi-item orders first, and optionally attach localized buyer rating footers."
        steps={FLIPKART_STEPS}
        highlights={FLIPKART_HIGHLIGHTS}
        highlightsHeading="Built for Flipkart Seller Hub Dispatches"
        faqsHeading="Flipkart Label Cropper FAQs"
        faqs={FLIPKART_FAQS}
        softwareAppJsonLd={{
          name: 'Flipkart Thermal Label Cropper',
          description: PAGE_DESCRIPTION,
          path: '/flipkart-label-cropper',
          featureList: FLIPKART_FEATURES,
        }}
        relatedLinks={[
          {
            href: '/',
            label: 'Combined Meesho & Flipkart Cropper',
            description: 'Combine Flipkart and Meesho batches in a single print stack.',
          },
          {
            href: '/meesho-label-cropper',
            label: 'Meesho Label Cropper',
            description: 'Switch between Label + Tax Invoice and Shipping Label Only.',
          },
          {
            href: '/thermal-4x6-guide',
            label: '4×6 Thermal Printer Guide',
            description: 'Set up 100×150 mm rolls, 203 DPI contrast, and packing workflows.',
          },
        ]}
      />
    </>
  );
}
