import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import QrScanner from 'qr-scanner';
import {
  AppRoot, Badge, Button, Caption, Cell, IconButton, Input, List,
  Placeholder, Section, Tabbar,
} from '@telegram-apps/telegram-ui';
import '@telegram-apps/telegram-ui/dist/styles.css';
import './style.css';

type Pair = { battery: string; bike: string };
type Page = 'replacement' | 'count';

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready: () => void;
        expand: () => void;
        sendData: (data: string) => void;
      };
    };
  }
}

const maxPairs = 30;
const maxTelegramDataBytes = 4096;
const bikeNumberPattern = /^[A-Z]{2}[0-9]{3}[A-Z]$/;

function App() {
  const [page, setPage] = useState<Page>('replacement');
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [battery, setBattery] = useState('');
  const [bike, setBike] = useState('');
  const [counts, setCounts] = useState(['', '', '', '']);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [bikeFormatError, setBikeFormatError] = useState(false);
  const video = useRef<HTMLVideoElement | null>(null);
  const reader = useRef<HTMLDivElement | null>(null);
  const scanner = useRef<QrScanner | null>(null);
  const scanGeneration = useRef(0);

  useEffect(() => {
    window.Telegram?.WebApp?.ready();
    window.Telegram?.WebApp?.expand();

    return () => {
      scanGeneration.current += 1;
      scanner.current?.destroy();
      scanner.current = null;
    };
  }, []);

  useEffect(() => {
    if (scanning) reader.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [scanning]);

  function stopScan() {
    scanGeneration.current += 1;
    scanner.current?.destroy();
    scanner.current = null;
    setScanning(false);
  }

  function navigate(nextPage: Page) {
    if (page === 'replacement' && nextPage !== 'replacement') stopScan();
    setPage(nextPage);
  }

  async function startScan() {
    const videoElement = video.current;
    if (!videoElement) return;

    setError('');
    setScanning(true);
    const generation = ++scanGeneration.current;
    const qr = new QrScanner(
      videoElement,
      (result) => {
        if (generation !== scanGeneration.current) return;
        scanGeneration.current += 1;
        setBattery(result.data.trim());
        setScanning(false);
        scanner.current?.destroy();
        scanner.current = null;
      },
      {
        onDecodeError: () => undefined,
        preferredCamera: 'environment',
        maxScansPerSecond: 10,
        calculateScanRegion: (element) => {
          const width = Math.floor(element.videoWidth * 0.9);
          const height = Math.floor(element.videoHeight * 0.9);
          const downScaledWidth = Math.min(width, 800);
          const downScaledHeight = Math.round(downScaledWidth * height / width);
          return {
            x: Math.floor((element.videoWidth - width) / 2),
            y: Math.floor((element.videoHeight - height) / 2),
            width,
            height,
            downScaledWidth,
            downScaledHeight,
          };
        },
        highlightScanRegion: false,
        highlightCodeOutline: false,
        returnDetailedScanResult: true,
      },
    );
    qr.setInversionMode('both');
    scanner.current = qr;

    try {
      await qr.start();
      // Use optical camera zoom when the device exposes it. Unsupported cameras
      // keep scanning at their default zoom.
      const track = (videoElement.srcObject as MediaStream | null)?.getVideoTracks()[0];
      if (track) {
        try {
          await track.applyConstraints({ advanced: [{ zoom: 3 } as MediaTrackConstraintSet] });
        } catch {
          // Zoom is optional and is not supported by every browser or camera.
        }
      }
    } catch {
      qr.destroy();
      if (scanner.current === qr) scanner.current = null;
      if (generation === scanGeneration.current) {
        setScanning(false);
        setError('Не удалось открыть камеру. Разрешите доступ и отсканируйте QR-код на батарее.');
      }
    }
  }

  function addPair(event: React.FormEvent) {
    event.preventDefault();
    const newBattery = battery.trim();
    const newBike = bike.trim();
    if (!newBattery) return;
    if (!bikeNumberPattern.test(newBike)) {
      setBikeFormatError(true);
      setError('Формат номера байка: YX341T (две заглавные латинские буквы, три цифры, заглавная буква).');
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
      setError('Список слишком большой для отправки. Удалите или сократите часть записей.');
      return;
    }

    const telegram = window.Telegram?.WebApp;
    if (!telegram) {
      setError('Откройте страницу через Telegram, чтобы отправить итог в чат.');
      return;
    }
    telegram.sendData(data);
  }

  function finishCount(event: React.FormEvent) {
    event.preventDefault();
    const values = counts.map((value) => Number(value));
    const data = JSON.stringify({
      type: 'count-summary',
      newWorking: values[0],
      oldWorking: values[1],
      newDefective: values[2],
      oldDefective: values[3],
    });
    const telegram = window.Telegram?.WebApp;
    if (!telegram) {
      setError('Откройте страницу через Telegram, чтобы отправить итог в чат.');
      return;
    }
    telegram.sendData(data);
  }

  return (
    <AppRoot>
      <main>
        <List>
          {page === 'replacement' ? (
            <>
              <Section header="Добавить замену" footer="Укажите байк и батарею, которую выдали">
                <form className="entry-form" onSubmit={addPair}>
                  <label htmlFor="bike">Номер байка</label>
                  <Input
                    id="bike"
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
                  <label htmlFor="battery">Номер батареи</label>
                  <Input id="battery" value={battery} disabled placeholder="Отсканируйте QR-код на батарее" />
                  <div ref={reader} className="reader" hidden={!scanning}>
                    <video ref={video} muted playsInline />
                  </div>
                  <div className="actions">
                    <Button mode="bezeled" type="button" onClick={() => scanning ? stopScan() : void startScan()}>
                      {scanning ? 'Остановить' : 'Сканировать'}
                    </Button>
                    <Button type="submit" disabled={!battery.trim() || pairs.length >= maxPairs}>
                      Добавить пару
                    </Button>
                  </div>
                  {error && <Caption role="alert" className="error">{error}</Caption>}
                </form>
              </Section>
              <Section
                header={<Section.Header>Список замен <Badge type="number">{pairs.length} / {maxPairs}</Badge></Section.Header>}
                footer="Проверьте добавленные пары перед отправкой"
              >
                {pairs.length ? pairs.map((pair, index) => (
                  <Cell
                    key={`${index}-${pair.battery}`}
                    subtitle={pair.battery}
                    after={
                      <IconButton
                        mode="plain"
                        aria-label={`Удалить пару ${index + 1}`}
                        onClick={() => setPairs((current) => current.filter((_, pairIndex) => pairIndex !== index))}
                      >
                        <svg width="24" height="24" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18" />
                          <path d="M8 6V4h8v2" />
                          <path d="m19 6-1 14H6L5 6" />
                          <path d="M10 11v5M14 11v5" />
                        </svg>
                      </IconButton>
                    }
                  >
                    {pair.bike}
                  </Cell>
                )) : <Placeholder description="Добавленные пары появятся здесь" />}
              </Section>
              <Button stretched size="l" disabled={!pairs.length} onClick={finish}>Завершить замену</Button>
            </>
          ) : (
            <Section header="Подсчет батарей" footer="Укажите кол-во рабочих и бракованных батарей">
              <form className="entry-form" onSubmit={finishCount}>
                {['Новые рабочие', 'Старые рабочие', 'Новые брак', 'Старые брак'].map((label, index) => (
                  <React.Fragment key={label}>
                    <label htmlFor={`count-${index}`}>{label}</label>
                    <Input
                      id={`count-${index}`}
                      type="number"
                      min="0"
                      step="1"
                      required
                      inputMode="numeric"
                      value={counts[index]}
                      onChange={(event) => setCounts((current) => current.map((value, i) => i === index ? event.target.value : value))}
                      placeholder="0"
                    />
                  </React.Fragment>
                ))}
                {error && <Caption role="alert" className="error">{error}</Caption>}
                <Button stretched size="l" type="submit" disabled={counts.some((count) => !count.trim())}>
                  Завершить подсчет
                </Button>
              </form>
            </Section>
          )}
        </List>
      </main>
      <Tabbar role="navigation" aria-label="Разделы приложения">
        <Tabbar.Item text="Замена" selected={page === 'replacement'} aria-current={page === 'replacement' ? 'page' : undefined} onClick={() => navigate('replacement')}>
          <svg width="28" height="28" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="7" width="17" height="10" rx="2" />
            <path d="M21 10v4M7 10v4m4-4v4m4-4v4" />
          </svg>
        </Tabbar.Item>
        <Tabbar.Item text="Подсчет" selected={page === 'count'} aria-current={page === 'count' ? 'page' : undefined} onClick={() => navigate('count')}>
          <svg width="28" height="28" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 4h14v16H5zM8 8h8M8 12h5M8 16h3" />
            <path d="m15 15 1.5 1.5L20 13" />
          </svg>
        </Tabbar.Item>
      </Tabbar>
    </AppRoot>
  );
}

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <Analytics />
    <SpeedInsights />
  </>,
);
