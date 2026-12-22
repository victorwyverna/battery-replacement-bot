import { createWorker, OEM, PSM, type Worker } from 'tesseract.js';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import englishModel from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';

function findBikeNumber(text: string) {
  const matches = text
    .toUpperCase()
    .matchAll(/\b([A-Z]{2})\s*([0-9O]\s*[0-9O]\s*[0-9O])\s*([A-Z])\b/g);
  const numbers = new Set<string>();
  for (const [, prefix, digits, suffix] of matches) {
    if (/\d/.test(digits)) {
      numbers.add(
        prefix + digits.replace(/\s/g, '').replace(/O/g, '0') + suffix,
      );
    }
  }
  return numbers.size === 1 ? numbers.values().next().value : undefined;
}

export async function recognizeBikeNumber(
  photo: HTMLCanvasElement,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  const langPath = new URL('.', new URL(englishModel, window.location.href))
    .href;

  const worker = await new Promise<Worker>((resolve, reject) => {
    void createWorker('eng', OEM.LSTM_ONLY, {
      workerPath,
      corePath,
      langPath,
      workerBlobURL: false,
      cacheMethod: 'none',
      errorHandler: reject,
    }).then(resolve, reject);
  });

  let abort!: () => void;
  const canceled = new Promise<never>((_, reject) => {
    abort = () => reject(signal.reason);
  });

  try {
    signal.throwIfAborted();
    signal.addEventListener('abort', abort, { once: true });
    return await Promise.race([
      readBikeNumber(worker, photo, signal),
      canceled,
    ]);
  } finally {
    signal.removeEventListener('abort', abort);
    await worker.terminate();
  }
}

async function readBikeNumber(
  worker: Worker,
  photo: HTMLCanvasElement,
  signal: AbortSignal,
) {
  await worker.setParameters({
    tessedit_pageseg_mode: PSM.SPARSE_TEXT,
    tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  });
  signal.throwIfAborted();
  const fullFrame = await worker.recognize(photo);
  signal.throwIfAborted();
  const number = findBikeNumber(fullFrame.data.text);
  if (number) return number;

  // Read the centered plate as one block so isolated characters aren't skipped.
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
  signal.throwIfAborted();
  const center = await worker.recognize(photo, {
    rectangle: {
      left: Math.round(photo.width * 0.2),
      top: Math.round(photo.height * 0.25),
      width: Math.round(photo.width * 0.6),
      height: Math.round(photo.height * 0.6),
    },
  });
  return findBikeNumber(center.data.text);
}
