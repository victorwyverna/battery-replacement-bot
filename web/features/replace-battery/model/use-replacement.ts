import { useState, type FormEvent } from 'react';
import { useSession } from '../../../entities/session';
import { sendTelegramData } from '../../../shared/lib/telegram';
import { useQrScanner } from '../../../shared/lib/qr-scanner';

export const maxPairs = 30;
const maxTelegramDataBytes = 4096;
const bikeNumberPattern = /^[A-Z]{2}[0-9]{3}[A-Z]$/;

export function useReplacement() {
  const { pairs, setPairs, battery, setBattery, bike, setBike } = useSession();
  const [error, setError] = useState<{
    message: string;
    source: 'form' | 'finish';
  } | null>(null);
  const [bikeFormatError, setBikeFormatError] = useState(false);
  const { scanning, video, reader, startScan, stopScan } = useQrScanner(
    setBattery,
    setFormError,
  );
  function addPair(event: FormEvent) {
    event.preventDefault();
    const newBattery = battery.trim();
    const newBike = bike.trim();
    if (!newBattery) return;
    if (!bikeNumberPattern.test(newBike)) {
      setBikeFormatError(true);
      setFormError(
        'Формат номера байка: YX341T (две заглавные латинские буквы, три цифры, заглавная буква).',
      );
      return;
    }
    if (pairs.length >= maxPairs) {
      setFormError(`За одну сессию можно добавить не более ${maxPairs} пар.`);
      return;
    }

    setPairs((current) => [...current, { battery: newBattery, bike: newBike }]);
    setBattery('');
    setBike('');
    setBikeFormatError(false);
    setError(null);
  }

  function finish() {
    if (!pairs.length) return;

    const data = JSON.stringify({ type: 'replacement-summary', pairs });
    if (new TextEncoder().encode(data).length > maxTelegramDataBytes) {
      setError({
        message:
          'Список слишком большой для отправки. Удалите или сократите часть записей.',
        source: 'finish',
      });
      return;
    }

    const error = sendTelegramData(data);
    if (error) setError({ message: error, source: 'finish' });
  }

  function setFormError(message: string) {
    setError(message ? { message, source: 'form' } : null);
  }

  function changeBike(value: string) {
    setBike(value);
    if (bikeFormatError && bikeNumberPattern.test(value)) {
      setBikeFormatError(false);
      setError(null);
    }
  }

  function removePair(index: number) {
    setPairs((current) =>
      current.filter((_, pairIndex) => pairIndex !== index),
    );
  }

  return {
    pairs,
    battery,
    bike,
    error,
    bikeFormatError,
    changeBike,
    addPair,
    removePair,
    finish,
    scanning,
    video,
    reader,
    startScan,
    stopScan,
  };
}
