import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  MessageSquareHeart,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { SeoContentSection } from '@/components/SeoContentSection';
import { buildPageMetadata } from '@/lib/seo';

const PAGE_TITLE = '4×6 Thermal Printer Setup Guide for Meesho & Flipkart Sellers';
const PAGE_DESCRIPTION =
  'Step-by-step guide to 4×6 inch (100×150 mm, 203 DPI) thermal shipping label printing for Indian ecommerce sellers: printer driver settings, Multi-SKU first packing workflow, and regional state-language rating inserts.';

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/thermal-4x6-guide',
  keywords: [
    '4x6 thermal printer setup india',
    '100x150mm shipping label settings',
    '203 dpi barcode printing tips',
    'meesho flipkart thermal printer guide',
    'multi sku packing workflow',
    'regional language thank you insert ecommerce',
  ],
});

const PRINTER_SPECS = [
  {
    label: 'Page Size',
    value: '4 × 6 in (288 × 432 pt)',
    note: 'Matches standard direct thermal label rolls with zero rescaling.',
  },
  {
    label: 'Metric Label Stock',
    value: '100 × 150 mm',
    note: 'Select 100×150 mm (or 4×6 in) in your printer driver preferences.',
  },
  {
    label: 'Thermal Resolution',
    value: '203 DPI Native',
    note: 'Vector PDF barcodes stay razor-sharp without screenshot fuzziness.',
  },
  {
    label: 'Footer Card Raster',
    value: '300 DPI High-Contrast',
    note: 'Regional scripts render crisply in pure Thermal B&W or Color mode.',
  },
];

const GUIDE_STEPS = [
  {
    title: 'Set Paper Size to 4×6 in (100×150 mm)',
    description:
      'In Windows Printers & Scanners or macOS Print dialog, create or select the 100×150 mm (4×6 in) stock size with 0 mm margins.',
  },
  {
    title: 'Calibrate Label Gaps Once per Roll',
    description:
      'After loading a new fan-fold stack or roll, run auto-gap calibration on your thermal printer so every label tears cleanly at the perforation.',
  },
  {
    title: 'Print at Actual Size / 100% Scale',
    description:
      'Disable Fit to Printable Area or Shrink Oversized Pages. CropLabel already leaves safe outer margins (6 pt) around the label and 22 pt bottom stamp strip.',
  },
  {
    title: 'Dial In Darkness & Print Speed',
    description:
      'For 203 DPI direct thermal printers, medium-high darkness (8–12 out of 15) and moderate speed yield dark, scannable AWB bars without smearing.',
  },
];

const GUIDE_FAQS = [
  {
    question: 'Why does my 4×6 shipping label print too small or cut off on one side?',
    answer:
      'This usually happens when the browser or PDF viewer uses "Fit to page" with an A4 paper size selected in the printer driver. Set the driver stock to 4×6 in (100×150 mm) and choose Actual Size / 100% scale.',
  },
  {
    question: 'Is 203 DPI sharp enough for Meesho and Flipkart barcodes?',
    answer:
      'Yes. Standard 203 DPI thermal printers (TSC, Zebra, Xprinter, Godex, TVSE, HPRT) easily scan courier barcodes when the PDF keeps original vector paths instead of low-resolution raster screenshots.',
  },
  {
    question: 'Should I choose Thermal B&W or Color for the rating footer?',
    answer:
      'Always choose Thermal B&W for direct thermal printers—it uses crisp pure black-and-white strokes and avoids muddy gray dithering. Use Color only when printing on inkjet or color laser sticker sheets.',
  },
  {
    question: 'Why pack Multi-SKU orders before single-SKU orders?',
    answer:
      'Multi-SKU and multi-quantity orders are the easiest to mis-pick when packers are tired. Sorting them to the front of your print queue gets complex orders out of the way early, then lets your team breeze through identical single-SKU parcels.',
  },
];

export default function Thermal4x6GuidePage() {
  return (
    <div className="space-y-2">
      {/* Hero / Intro */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-brand-teal/35 bg-brand-teal-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-navy">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-teal-dark" aria-hidden="true" />
            Seller Operations Handbook
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">
            4×6 Thermal Printer Setup &amp; Packing Workflow Guide
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            A practical setup guide for Meesho and Flipkart sellers switching from cut-and-tape
            A4 paper sheets to crisp 4×6 inch (100×150 mm) direct thermal shipping labels—covering
            203 DPI sharpness, Multi-SKU first sorting, and regional thank-you inserts.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/meesho-label-cropper"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-navy-hover"
            >
              Open Meesho Cropper
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/flipkart-label-cropper"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-brand-navy shadow-xs transition-colors hover:border-brand-teal hover:bg-brand-teal-soft/50"
            >
              Open Flipkart Cropper
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Combined Tool
            </Link>
          </div>
        </div>
      </section>

      {/* Specs Grid */}
      <section
        aria-labelledby="guide-specs-heading"
        className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6 lg:px-8"
      >
        <h2
          id="guide-specs-heading"
          className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
        >
          Recommended 4×6 Thermal Label Specs
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRINTER_SPECS.map((spec) => (
            <div
              key={spec.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {spec.label}
              </p>
              <p className="mt-1.5 text-lg font-bold text-slate-900">{spec.value}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{spec.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Deep-Dive Cards */}
      <section className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 pt-8 lg:grid-cols-2 sm:px-6 lg:px-8">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Multi-SKU First Packing Workflow
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Printing orders in random marketplace order slows down picking and causes wrong-item
            returns. Use <strong>Multi-SKU First + SKU A → Z</strong> sorting to restructure your
            dispatch stack automatically:
          </p>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                <strong>Pack complex orders first:</strong> Multi-SKU or multi-quantity parcels
                print at the very top so your team handles tricky combinations while focused.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                <strong>Batch single-SKU runs:</strong> Remaining single-item labels group by SKU
                alphabetically (or reverse Z → A) so you can grab one pile of inventory at a time.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                <strong>Verify with the bottom-left SKU stamp:</strong> The printed margin line
                keeps SKU and quantity visible in a single 268 pt strip along the bottom edge—even
                in Label Only mode.
              </span>
            </li>
          </ul>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
              <MessageSquareHeart className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Regional State-Language Rating Inserts
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Instead of paying extra to print separate thank-you flyers for every parcel, attach a
            compact localized footer card right beneath the cropped shipping label:
          </p>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                <strong>Speaks the buyer&apos;s language:</strong> ISO{' '}
                <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] font-semibold">
                  IN-XX
                </code>{' '}
                codes and state names map parcels across 12 Indian languages automatically.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                <strong>Natural copy variety:</strong> Each language pack includes 13 rotating
                thank-you messages tailored to Meesho or Flipkart, with one-click shuffle controls.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                <strong>Thermal-safe contrast:</strong> Choose <em>Thermal B&amp;W</em> mode for
                direct thermal rolls so every star icon and regional script prints clean and dark.
              </span>
            </li>
          </ul>
        </article>
      </section>

      {/* Troubleshooting Strip */}
      <section className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#16235E] bg-brand-navy p-6 text-white sm:flex-row sm:items-center sm:p-7">
          <div className="flex items-start gap-3">
            <Printer className="mt-0.5 h-6 w-6 shrink-0 text-brand-teal" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold">Ready to test on your next dispatch batch?</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                Drop any Meesho or Flipkart A4 PDF to inspect live 4×6 previews, SKU counts, and
                regional footer output—nothing leaves your browser.
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-teal-dark"
          >
            Start Cropping Free
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <SeoContentSection
        howToHeading="Step-by-Step Thermal Printer Calibration Checklist"
        howToIntro="Follow these four quick driver checks once before printing your sorted labels-4x6-sorted.pdf file."
        steps={GUIDE_STEPS}
        languagesHeading="12 Regional Languages Available for Thermal Rating Footers"
        faqsHeading="4×6 Thermal Printing FAQs"
        faqs={GUIDE_FAQS}
        relatedLinks={[
          {
            href: '/',
            label: 'Combined Label Cropper',
            description: 'Crop Meesho and Flipkart PDFs together into one 4×6 stack.',
          },
          {
            href: '/meesho-label-cropper',
            label: 'Meesho Label Cropper',
            description: 'Toggle Tax Invoice on/off for Valmo, Shadowfax & Delhivery.',
          },
          {
            href: '/flipkart-label-cropper',
            label: 'Flipkart Label Cropper',
            description: 'Centered E-Kart Logistics crop with IN-XX language detection.',
          },
        ]}
      />
    </div>
  );
}
