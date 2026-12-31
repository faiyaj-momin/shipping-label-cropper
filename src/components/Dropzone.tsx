'use client';

import { useRef, useState } from 'react';
import { FileText, Plus, ShieldCheck, Upload } from 'lucide-react';

export interface DropzoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
  hasFiles?: boolean;
  fileCount?: number;
  platformHint?: 'all' | 'meesho' | 'flipkart';
  error?: string | null;
}

const PLATFORM_COPY: Record<'all' | 'meesho' | 'flipkart', string> = {
  all: 'Meesho & Flipkart',
  meesho: 'Meesho',
  flipkart: 'Flipkart',
};

function isPdfFile(file: File): boolean {
  return (
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')
  );
}

export function Dropzone({
  onFilesSelected,
  disabled = false,
  hasFiles = false,
  fileCount = 0,
  platformHint = 'all',
  error = null,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [rejectedNotice, setRejectedNotice] = useState<string | null>(null);

  const handleIncomingFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled) {
      return;
    }

    const allFiles = Array.from(fileList);
    const pdfFiles = allFiles.filter(isPdfFile);
    const rejectedCount = allFiles.length - pdfFiles.length;

    if (rejectedCount > 0) {
      setRejectedNotice(
        rejectedCount === 1
          ? 'Skipped 1 non-PDF file. Please upload PDF shipping label files only.'
          : `Skipped ${rejectedCount} non-PDF files. Please upload PDF shipping label files only.`
      );
    } else {
      setRejectedNotice(null);
    }

    if (pdfFiles.length > 0) {
      onFilesSelected(pdfFiles);
    }
  };

  const openFilePicker = () => {
    if (!disabled) {
      inputRef.current?.click();
    }
  };

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    handleIncomingFiles(event.dataTransfer.files);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    handleIncomingFiles(event.target.files);
    // Reset input so re-selecting the same file triggers onChange again.
    event.target.value = '';
  };

  const platformLabel = PLATFORM_COPY[platformHint];

  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={`Upload ${platformLabel} PDF shipping labels`}
        aria-disabled={disabled}
        onClick={openFilePicker}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openFilePicker();
          }
        }}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={[
          'group rounded-xl border-2 border-dashed transition-colors cursor-pointer select-none',
          disabled ? 'opacity-60 cursor-not-allowed' : '',
          isDragging
            ? 'border-brand-teal bg-brand-teal-soft/70'
            : 'border-slate-300 bg-white hover:border-brand-teal hover:bg-brand-teal-soft/30',
          hasFiles ? 'px-4 py-3.5' : 'px-6 py-10 text-center',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <input
          ref={inputRef}
          data-testid="pdf-file-input"
          type="file"
          accept="application/pdf,.pdf"
          multiple
          disabled={disabled}
          onChange={handleInputChange}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
        />

        {hasFiles ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-navy text-white">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-brand-navy">
                  {fileCount} PDF {fileCount === 1 ? 'file' : 'files'} loaded
                </p>
                <p className="text-xs text-slate-500">
                  Drop more {platformLabel} PDFs here or click to add another batch
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-brand-teal/40 bg-brand-teal-soft/70 px-3 py-1.5 text-xs font-semibold text-brand-navy shadow-xs group-hover:border-brand-teal">
              <Plus className="h-3.5 w-3.5 text-brand-teal-dark" aria-hidden="true" />
              Add PDFs
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-navy text-white shadow-xs ring-4 ring-brand-teal/15">
              <Upload className="h-5 w-5 text-[#4CE5E5]" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-brand-navy">
              Drop {platformLabel} label PDFs here
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-600">
              Upload one or multiple A4 shipping label PDFs. Barcodes stay sharp vector paths
              on 4×6&quot; thermal sheets (288 × 432 pt).
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-navy px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors group-hover:bg-brand-navy-hover">
              <FileText className="h-4 w-4" aria-hidden="true" />
              Choose PDF Files
            </div>
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-teal-dark">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              100% private — PDFs are cropped locally in your browser and never uploaded.
            </p>
          </div>
        )}
      </div>

      {(rejectedNotice || error) && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
        >
          {error ?? rejectedNotice}
        </p>
      )}
    </div>
  );
}
