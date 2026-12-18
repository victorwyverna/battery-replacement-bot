import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import QrScanner from 'qr-scanner';
import { AppRoot } from '@telegram-apps/telegram-ui';
import '@telegram-apps/telegram-ui/dist/styles.css';
import './style.css';
import { Badge } from './components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';

type Pair = { battery: string; bike: string };
type Page = 'replacement' | 'count' | 'replacement-2' | 'count-2';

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
    <main>
      {page === 'replacement' && <>
      <Card className="entry-card">
        <CardHeader>
          <CardTitle>Добавить замену</CardTitle>
          <CardDescription>Укажите байк и батарею, которую выдали</CardDescription>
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

            <div ref={reader} className={scanning ? 'reader visible' : 'reader'}>
              <video ref={video} className="qr-video" muted playsInline />
            </div>

            <div className="actions">
              <Button variant="secondary" type="button" onClick={() => scanning ? void stopScan() : void startScan()}>
                {scanning ? 'Остановить' : 'Сканировать'}
              </Button>
              <Button type="submit" disabled={!battery.trim() || pairs.length >= maxPairs}>
                Добавить пару
              </Button>
            </div>
          </form>
          {error && <p className="error" role="alert">{error}</p>}
        </CardContent>
      </Card>

      <section className="list-section">
        <div className="list-head">
          <div>
            <div className="list-title">
              <h2>Список замен</h2>
              <Badge>{pairs.length} / {maxPairs}</Badge>
            </div>
            <p className="list-subtitle">Проверьте добавленные пары перед отправкой</p>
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
                  onClick={() => setPairs((current) => current.filter((_, pairIndex) => pairIndex !== index))}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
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
      </>}

      {page === 'count' && <Card className="entry-card">
        <CardHeader>
          <CardTitle>Подсчет батарей</CardTitle>
          <CardDescription>Укажите кол-во рабочих и бракованных батарей</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="entry-form" onSubmit={finishCount}>
            <div className="count-fields">
              {['Новые рабочие', 'Старые рабочие', 'Новые брак', 'Старые брак'].map((label, index) => (
                <div className="field" key={label}>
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
                </div>
              ))}
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <Button className="finish" type="submit" disabled={!counts.every((count) => count.trim() !== '')}>
              Завершить подсчет
            </Button>
          </form>
        </CardContent>
      </Card>}

      <nav className="bottom-nav" aria-label="Разделы приложения">
        <button
          className={page === 'replacement' ? 'nav-item active' : 'nav-item'}
          type="button"
          aria-current={page === 'replacement' ? 'page' : undefined}
          onClick={() => navigate('replacement')}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="7" width="17" height="10" rx="2" />
            <path d="M21 10v4M7 10v4m4-4v4m4-4v4" />
          </svg>
          <span>Замена</span>
        </button>
        <button
          className={page === 'count' ? 'nav-item active' : 'nav-item'}
          type="button"
          aria-current={page === 'count' ? 'page' : undefined}
          onClick={() => navigate('count')}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 4h14v16H5zM8 8h8M8 12h5M8 16h3" />
            <path d="m15 15 1.5 1.5L20 13" />
          </svg>
          <span>Подсчет</span>
        </button>
        <button
          className={page === 'replacement-2' ? 'nav-item active' : 'nav-item'}
          type="button"
          aria-current={page === 'replacement-2' ? 'page' : undefined}
          onClick={() => navigate('replacement-2')}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="7" width="17" height="10" rx="2" />
            <path d="M21 10v4M7 10v4m4-4v4m4-4v4" />
          </svg>
          <span>Замена 2</span>
        </button>
        <button
          className={page === 'count-2' ? 'nav-item active' : 'nav-item'}
          type="button"
          aria-current={page === 'count-2' ? 'page' : undefined}
          onClick={() => navigate('count-2')}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 4h14v16H5zM8 8h8M8 12h5M8 16h3" />
            <path d="m15 15 1.5 1.5L20 13" />
          </svg>
          <span>Подсчет 2</span>
        </button>
      </nav>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <AppRoot>
    <App />
    <Analytics />
    <SpeedInsights />
  </AppRoot>,
);
