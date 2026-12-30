import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '..');
const sourcePath = resolve(projectRoot, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs');
const targetDir = resolve(projectRoot, 'public');
const targetPath = resolve(targetDir, 'pdf.worker.min.mjs');

if (!existsSync(sourcePath)) {
  console.error(`pdfjs-dist worker not found at ${sourcePath}`);
  process.exit(1);
}

mkdirSync(targetDir, { recursive: true });
copyFileSync(sourcePath, targetPath);
console.log(`Copied pdf.worker.min.mjs to ${targetPath}`);
