import { createWorker, OEM, PSM, type Worker } from 'tesseract.js';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import englishModel from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';

export async function recognizeImageText(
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

  try {
    signal.throwIfAborted();
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SPARSE_TEXT,
    });
    const result = await worker.recognize(photo);
    return result.data.text;
  } finally {
    await worker.terminate();
  }
}
