'use client';

import { ClipboardList, Layers, Shuffle, Trash2 } from 'lucide-react';
import type { SkuSummaryBucket } from '@/lib/labelSort';
import type { PaymentType } from '@/types/label';

export interface SkuSummaryBarProps {
  buckets: SkuSummaryBucket[];
  totalLabels: number;
  unfilteredTotal: number;
  fileCount: number;
  platformCounts: { meesho: number; flipkart: number; unknown: number };
  courierOptions: Array<{ name: string; count: number }>;
  paymentCounts: { cod: number; prepaid: number; unknown: number };
  courierFilter: string | 'all';
  paymentFilter: PaymentType | 'all';
  onCourierFilterChange: (courier: string | 'all') => void;
  onPaymentFilterChange: (payment: PaymentType | 'all') => void;
  onDownloadPicklist: () => void;
  onShuffleAll: () => void;
  onClearAll: () => void;
  footerEnabled: boolean;
  isBusy?: boolean;
}

export function SkuSummaryBar({
  buckets,
  totalLabels,
  unfilteredTotal,
  fileCount,
  platformCounts,
  courierOptions,
  paymentCounts,
  courierFilter,
  paymentFilter,
  onCourierFilterChange,
  onPaymentFilterChange,
  onDownloadPicklist,
  onShuffleAll,
  onClearAll,
  footerEnabled,
  isBusy = false,
}: SkuSummaryBarProps) {
  const isFiltered = courierFilter !== 'all' || paymentFilter !== 'all';

  return (
    <section
      aria-label="SKU Summary"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            {isFiltered
              ? `${totalLabels} of ${unfilteredTotal} Labels`
              : `${totalLabels} ${totalLabels === 1 ? 'Label' : 'Labels'}`}
          </h2>
          <span className="text-xs text-slate-400">·</span>
          <span className="text-xs font-medium text-slate-600">
            {fileCount} {fileCount === 1 ? 'PDF' : 'PDFs'}
          </span>

          {platformCounts.meesho > 0 && (
            <span className="rounded-full bg-fuchsia-50 px-2.5 py-0.5 text-[11px] font-semibold text-fuchsia-800 border border-fuchsia-200">
              Meesho: {platformCounts.meesho}
            </span>
          )}
          {platformCounts.flipkart > 0 && (
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 border border-sky-200">
              Flipkart: {platformCounts.flipkart}
            </span>
          )}
          {platformCounts.unknown > 0 && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-300">
              Unrecognized: {platformCounts.unknown}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDownloadPicklist}
            disabled={isBusy || totalLabels === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            title="Download standalone packing picklist summary PDF"
          >
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            Download Picklist PDF
          </button>

          <button
            type="button"
            onClick={onShuffleAll}
            disabled={!footerEnabled}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            title={
              footerEnabled
                ? 'Randomize thank-you messages for every label'
                : 'Enable the Shop Name & Rating Footer to shuffle messages'
            }
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Shuffle All Messages
          </button>

          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear All
          </button>
        </div>
      </div>

      {/* Courier & Payment Filters */}
      {(courierOptions.length > 0 || paymentCounts.cod > 0 || paymentCounts.prepaid > 0) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
          {courierOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by courier">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-0.5">
                Courier:
              </span>
              <button
                type="button"
                onClick={() => onCourierFilterChange('all')}
                aria-pressed={courierFilter === 'all'}
                className={[
                  'rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors',
                  courierFilter === 'all'
                    ? 'border-brand-navy bg-brand-navy text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-teal',
                ].join(' ')}
              >
                All
              </button>
              {courierOptions.map((c) => {
                const active = courierFilter.toLowerCase() === c.name.toLowerCase();
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => onCourierFilterChange(c.name)}
                    aria-pressed={active}
                    className={[
                      'rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors',
                      active
                        ? 'border-brand-navy bg-brand-navy text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-teal',
                    ].join(' ')}
                  >
                    {c.name} ({c.count})
                  </button>
                );
              })}
            </div>
          )}

          {(paymentCounts.cod > 0 || paymentCounts.prepaid > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto" role="group" aria-label="Filter by payment">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-0.5">
                Payment:
              </span>
              {(['all', 'cod', 'prepaid'] as const).map((mode) => {
                if (mode === 'cod' && paymentCounts.cod === 0) return null;
                if (mode === 'prepaid' && paymentCounts.prepaid === 0) return null;
                const active = paymentFilter === mode;
                const label =
                  mode === 'all'
                    ? 'All'
                    : mode === 'cod'
                      ? `COD (${paymentCounts.cod})`
                      : `Prepaid (${paymentCounts.prepaid})`;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onPaymentFilterChange(mode)}
                    aria-pressed={active}
                    className={[
                      'rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors',
                      active
                        ? 'border-brand-navy bg-brand-navy text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-teal',
                    ].join(' ')}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {buckets.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {buckets.map((bucket) => {
            const isUnknown =
              bucket.key === 'Unrecognized' || bucket.key === 'Unknown SKU';

            return (
              <div
                key={bucket.key}
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs',
                  bucket.isMultiSku
                    ? 'border-amber-300 bg-amber-50 text-amber-900 font-semibold'
                    : isUnknown
                      ? 'border-slate-300 bg-slate-100 text-slate-600'
                      : 'border-slate-200 bg-slate-50 text-slate-800',
                ].join(' ')}
              >
                {bucket.isMultiSku && (
                  <Layers className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                )}
                <span className="font-semibold">{bucket.key}</span>
                <span className="rounded bg-white/80 px-1.5 py-0.5 text-[11px] font-bold text-slate-700 border border-black/5">
                  {bucket.labelCount}
                </span>
                {bucket.totalQty > 0 && (
                  <span className="text-[11px] opacity-75">
                    Qty {bucket.totalQty}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
