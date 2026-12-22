import { createWorker, OEM, PSM, type Worker } from 'tesseract.js';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import englishModel from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';
import { prepareBikePlates } from './prepare-bike-plate';

function findBikeNumber(text: string, aligned = false) {
  // On an isolated plate, allow an S read in a digit position to represent 5.
  const pattern = aligned
    ? /^\s*([A-Z]{2})\s*((?:[0-9OS]\s*){3})([A-Z])\s*$/g
    : /\b([A-Z]{2})\s*((?:[0-9O]\s*){3})([A-Z])\b/g;
  const matches = text.toUpperCase().matchAll(pattern);
  const numbers = new Set<string>();
  for (const [, prefix, digits, suffix] of matches) {
    if (/\d/.test(digits)) {
      numbers.add(
        prefix +
          digits.replace(/\s/g, '').replace(/O/g, '0').replace(/S/g, '5') +
          suffix,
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
    tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  });
  signal.throwIfAborted();
  for (const plate of prepareBikePlates(photo)) {
    const aligned = await worker.recognize(plate);
    signal.throwIfAborted();
    const number = findBikeNumber(aligned.data.text, true);
    if (number) return number;
  }

  await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
  signal.throwIfAborted();
  const fullFrame = await worker.recognize(photo);
  signal.throwIfAborted();
  const number = findBikeNumber(fullFrame.data.text);
  if (number) return number;

  // Give Tesseract only the center pixels for the second pass.
  const center = photo.ownerDocument.createElement('canvas');
  center.width = Math.round(photo.width * 0.6);
  center.height = Math.round(photo.height * 0.6);
  const context = center.getContext('2d');
  if (!context) return;
  context.drawImage(
    photo,
    Math.round(photo.width * 0.2),
    Math.round(photo.height * 0.25),
    center.width,
    center.height,
    0,
    0,
    center.width,
    center.height,
  );

  await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
  signal.throwIfAborted();
  const croppedFrame = await worker.recognize(center);
  return findBikeNumber(croppedFrame.data.text);
}
