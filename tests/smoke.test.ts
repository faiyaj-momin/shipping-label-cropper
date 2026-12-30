import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

describe('project setup', () => {
  it('copies pdfjs worker to public directory', () => {
    expect(existsSync(resolve(process.cwd(), 'public/pdf.worker.min.mjs'))).toBe(true);
  });
});
