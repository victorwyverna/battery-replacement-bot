import React, { useRef, useState } from 'react';
import {
  AppRoot,
  Badge,
  Button,
  Cell,
  Input,
  List,
  Section,
} from '@telegram-apps/telegram-ui';
import { useSession } from '../../../entities/session';
import { sendTelegramData } from '../../../shared/lib/telegram';
import { useQrScanner } from '../../../shared/lib/qr-scanner';

const maxPairs = 30;
const maxTelegramDataBytes = 4096;
const bikeNumberPattern = /^[A-Z]{2}[0-9]{3}[A-Z]$/;

export function Replacement() {
  const { pairs, setPairs, battery, setBattery, bike, setBike } = useSession();
  const fieldsRoot = useRef<HTMLDivElement>(null);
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
    <List className="replacement-list">
      <Section
        header="Замена батарей"
        footer="Укажите номер байка курьера, отсканируйте QR-код батареи, которую выдали, а затем добавьте пару"
      >
        <div className="replacement-form">
          <form className="entry-form" onSubmit={addPair}>
            <AppRoot
              platform="base"
              appearance="light"
              portalContainer={fieldsRoot}
              className="replacement-fields"
            >
              <div className="replacement-field">
                <Input
                  id="bike"
                  header="Номер байка"
                  aria-label="Номер байка"
                  value={bike}
                  maxLength={6}
                  status={bikeFormatError ? 'error' : undefined}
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

              <div className="replacement-field">
                <Input
                  id="battery"
                  header="Номер батареи"
                  aria-label="Номер батареи"
                  value={battery}
                  maxLength={128}
                  disabled
                  placeholder="Отсканируйте QR-код на батарее"
                />
              </div>
            </AppRoot>

            <div
              ref={reader}
              className={scanning ? 'reader visible' : 'reader'}
            >
              <video ref={video} className="qr-video" muted playsInline />
            </div>

            <div className="actions">
              <Button
                mode="gray"
                size="m"
                stretched
                type="button"
                onClick={() => (scanning ? void stopScan() : void startScan())}
              >
                {scanning ? 'Остановить' : 'Сканировать'}
              </Button>
              <Button
                mode="filled"
                size="m"
                stretched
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
        </div>
      </Section>

      <Section
        header={
          <Section.Header>
            <span className="replacement-list-title">
              Список замен
              <Badge type="number" mode="gray">
                {pairs.length} / {maxPairs}
              </Badge>
            </span>
          </Section.Header>
        }
        footer="Проверьте добавленные пары перед отправкой"
      >
        {pairs.length ? (
          pairs.map((pair, index) => (
            <Cell
              key={`${index}-${pair.battery}`}
              subtitle={pair.battery}
              multiline
              after={
                <Button
                  className="replacement-remove-button"
                  mode="plain"
                  size="m"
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
              }
            >
              {pair.bike}
            </Cell>
          ))
        ) : (
          <div className="empty">
            <div>
              <p>Добавленные пары появятся здесь</p>
            </div>
          </div>
        )}
      </Section>

      <Button
        className="finish"
        mode="filled"
        size="m"
        stretched
        disabled={!pairs.length}
        onClick={finish}
      >
        Завершить замену
      </Button>
    </List>
  );
}
