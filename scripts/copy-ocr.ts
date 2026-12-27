import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

/** Puts the bill reader where the browser can fetch it, so it comes from this app and nowhere else. */
const FILES = [
  'tesseract.js/dist/worker.min.js',
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  'tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js',
  '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
];

await mkdir('public/ocr', { recursive: true });
await Promise.all(
  FILES.map((file) =>
    copyFile(path.join('node_modules', file), path.join('public/ocr', path.basename(file))),
  ),
);
