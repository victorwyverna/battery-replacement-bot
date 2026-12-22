import { useState } from 'react';
import {
  bikeNumberFormatError,
  bikeNumberPattern,
} from '../../../../shared/bike-number';
import { useSession } from '../../../entities/session';
import { usePhotoScanner } from '../../../shared/lib/photo-scanner';
import { sendTelegramData } from '../../../shared/lib/telegram';

export function useBikeRecording() {
  const { recordedBikes, setRecordedBikes, bikeDraft, setBikeDraft } =
    useSession();
  const [error, setError] = useState('');
  const [finishError, setFinishError] = useState('');
  const scanner = usePhotoScanner(readNumber, (source) =>
    setError(
      source === 'camera'
        ? 'Не удалось открыть камеру. Разрешите доступ к ней или введите номер вручную.'
        : 'Не удалось обработать снимок. Попробуйте ещё раз или введите номер вручную.',
    ),
  );
  const scanning = scanner.state !== 'closed';

  async function readNumber(frame: HTMLCanvasElement, signal: AbortSignal) {
    const { recognizeBikeNumber } = await import('./recognize-bike-number');
    const number = await recognizeBikeNumber(frame, signal);
    if (signal.aborted) return;

    if (number) {
      setBikeDraft(number);
    } else {
      setError(
        'Не удалось определить номер. Сделайте фото номера крупным планом или введите его вручную.',
      );
    }
  }

  function changeBikeDraft(value: string) {
    setBikeDraft(value);
    setError('');
  }

  function addBike() {
    if (scanning) return;
    const number = bikeDraft.trim().toUpperCase();
    if (!bikeNumberPattern.test(number)) {
      setError(bikeNumberFormatError);
      return;
    }

    setRecordedBikes((current) => [...current, number]);
    changeBikeDraft('');
    setFinishError('');
  }

  function removeBike(index: number) {
    setRecordedBikes((current) =>
      current.filter((_, position) => position !== index),
    );
    setFinishError('');
  }

  function finish() {
    if (!recordedBikes.length) return;
    const data = JSON.stringify({
      type: 'bikes-summary',
      bikes: recordedBikes,
    });
    if (data.length > 4096) {
      setFinishError(
        'Список слишком длинный для отправки. Удалите часть номеров.',
      );
      return;
    }
    setFinishError(sendTelegramData(data) ?? '');
  }

  return {
    scanner: {
      ...scanner,
      startScan: () => {
        setError('');
        return scanner.startScan();
      },
    },
    scanning,
    recordedBikes,
    bikeDraft,
    error,
    bikeFormatError: error === bikeNumberFormatError,
    finishError,
    changeBikeDraft,
    addBike,
    removeBike,
    finish,
  };
}
