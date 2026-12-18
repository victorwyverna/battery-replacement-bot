import React, { useState } from 'react';
import { useSession } from '../../../entities/session';
import { sendTelegramData } from '../../../shared/lib/telegram';
import {
  Badge,
  Button,
  Input,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '../../../shared/ui';
import { useQrScanner } from '../../../shared/lib/qr-scanner';

const maxPairs = 30;
const maxTelegramDataBytes = 4096;
const bikeNumberPattern = /^[A-Z]{2}[0-9]{3}[A-Z]$/;

export function Replacement() {
  const { pairs, setPairs, battery, setBattery, bike, setBike } = useSession();
  const [error, setError] = useState('');
  const [bikeFormatError, setBikeFormatError] = useState(false);
  const { scanning, video, reader, startScan, stopScan } = useQrScanner(
    setBattery,
    setError,
  );
  function addPair(event: React.FormEvent) {
    event.preventDefault();
    const newBattery = battery.trim();
    const newBike = bike.trim();
    if (!newBattery) return;
    if (!bikeNumberPattern.test(newBike)) {
      setBikeFormatError(true);
      setError(
        'Формат номера байка: YX341T (две заглавные латинские буквы, три цифры, заглавная буква).',
      );
      return;
    }
    if (pairs.length >= maxPairs) {
      setError(`За одну сессию можно добавить не более ${maxPairs} пар.`);
      return;
    }

    setPairs((current) => [...current, { battery: newBattery, bike: newBike }]);
    setBattery('');
    setBike('');
    setBikeFormatError(false);
    setError('');
  }

  function finish() {
    if (!pairs.length) return;

    const data = JSON.stringify({ type: 'replacement-summary', pairs });
    if (new TextEncoder().encode(data).length > maxTelegramDataBytes) {
      setError(
        'Список слишком большой для отправки. Удалите или сократите часть записей.',
      );
      return;
    }

    const error = sendTelegramData(data);
    if (error) setError(error);
  }

  return (
    <>
      <Card className="entry-card">
        <CardHeader>
          <CardTitle>Добавить замену</CardTitle>
          <CardDescription>
            Укажите байк и батарею, которую выдали
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="entry-form" onSubmit={addPair}>
            <div className="field">
              <label htmlFor="bike">Номер байка</label>
              <Input
                id="bike"
                value={bike}
                maxLength={6}
                className={bikeFormatError ? 'input-invalid' : ''}
                aria-invalid={bikeFormatError}
                onChange={(event) => {
                  const value = event.target.value;
                  setBike(value);
                  if (bikeFormatError && bikeNumberPattern.test(value)) {
                    setBikeFormatError(false);
                    setError('');
                  }
                }}
                placeholder="Например, YX341T"
              />
            </div>

            <div className="field">
              <label htmlFor="battery">Номер батареи</label>
              <Input
                id="battery"
                value={battery}
                maxLength={128}
                disabled
                placeholder="Отсканируйте QR-код на батарее"
              />
            </div>

            <div
              ref={reader}
              className={scanning ? 'reader visible' : 'reader'}
            >
              <video ref={video} className="qr-video" muted playsInline />
            </div>

            <div className="actions">
              <Button
                variant="secondary"
                type="button"
                onClick={() => (scanning ? void stopScan() : void startScan())}
              >
                {scanning ? 'Остановить' : 'Сканировать'}
              </Button>
              <Button
                type="submit"
                disabled={!battery.trim() || pairs.length >= maxPairs}
              >
                Добавить пару
              </Button>
            </div>
          </form>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      <section className="list-section">
        <div className="list-head">
          <div>
            <div className="list-title">
              <h2>Список замен</h2>
              <Badge>
                {pairs.length} / {maxPairs}
              </Badge>
            </div>
            <p className="list-subtitle">
              Проверьте добавленные пары перед отправкой
            </p>
          </div>
        </div>
        {pairs.length ? (
          <div className="pairs">
            {pairs.map((pair, index) => (
              <Card className="pair-card" key={`${index}-${pair.battery}`}>
                <div className="pair-text">
                  <strong className="pair-bike">{pair.bike}</strong>
                  <span className="pair-battery">{pair.battery}</span>
                </div>
                <Button
                  className="remove-button"
                  variant="ghost"
                  size="icon"
                  type="button"
                  aria-label={`Удалить пару ${index + 1}`}
                  title="Удалить"
                  onClick={() =>
                    setPairs((current) =>
                      current.filter((_, pairIndex) => pairIndex !== index),
                    )
                  }
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="m19 6-1 14H6L5 6" />
                    <path d="M10 11v5M14 11v5" />
                  </svg>
                </Button>
              </Card>
            ))}
          </div>
        ) : (
          <div className="empty">
            <div>
              <p>Добавленные пары появятся здесь</p>
            </div>
          </div>
        )}
      </section>

      <Button className="finish" disabled={!pairs.length} onClick={finish}>
        Завершить замену
      </Button>
    </>
  );
}
