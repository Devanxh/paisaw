import { type Receipt, readReceipt } from '@/lib/receipt';

/** Small print needs pixels, but far more than this only makes reading slower. */
const WIDTH = { min: 1100, max: 1800 };

async function prepare(photo: File): Promise<HTMLCanvasElement> {
  const image = await createImageBitmap(photo, { imageOrientation: 'from-image' });
  const scale = Math.min(Math.max(image.width, WIDTH.min), WIDTH.max) / image.width;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser can’t read photos.');
  context.filter = 'grayscale(1) contrast(1.2)';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas;
}

/**
 * Reads a photo of a bill on this device. The photo is never uploaded. The reader itself is about 5 MB
 * and is only fetched the first time someone scans.
 */
export async function scanBill(
  photo: File,
  digits: number,
  onProgress: (part: number) => void,
): Promise<Receipt> {
  const { createWorker, OEM, PSM } = await import('tesseract.js');
  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    workerPath: '/ocr/worker.min.js',
    corePath: '/ocr',
    langPath: '/ocr',
    logger: ({ status, progress }) => {
      if (status === 'recognizing text') onProgress(progress);
    },
  });
  try {
    await worker.setParameters({
      // Anything smarter takes the prices for a separate column and drops them.
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      preserve_interword_spaces: '1',
    });
    const { data } = await worker.recognize(await prepare(photo));
    return readReceipt(data.text, digits);
  } finally {
    await worker.terminate();
  }
}
