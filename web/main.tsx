import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import QrScanner from 'qr-scanner';
import './style.css';
import { Badge } from './components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';

const batteryIcon = new URL('./assets/battery-icon.jpg', import.meta.url).href;

type Pair = { battery: string; bike: string };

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

function App() {
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [battery, setBattery] = useState('');
  const [bike, setBike] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const video = useRef<HTMLVideoElement | null>(null);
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

  function stopScan() {
    scanGeneration.current += 1;
    scanner.current?.destroy();
    scanner.current = null;
    setScanning(false);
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
        setError('Не удалось открыть камеру. Разрешите доступ или введите код вручную.');
      }
    }
  }

  function addPair(event: React.FormEvent) {
    event.preventDefault();
    const newBattery = battery.trim();
    const newBike = bike.trim();
    if (!newBattery || !newBike) return;
    if (pairs.length >= maxPairs) {
      setError(`За одну сессию можно добавить не более ${maxPairs} пар.`);
      return;
    }

    setPairs((current) => [...current, { battery: newBattery, bike: newBike }]);
    setBattery('');
    setBike('');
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

  return (
    <main>
      <header className="topbar">
        <div className="brand">
          <span className="mark"><img src={batteryIcon} alt="" /></span>
          <div>
            <p className="eyebrow">Складской процесс</p>
            <h1>Замена батарей</h1>
          </div>
        </div>
        <Badge className="session-badge">Новая сессия</Badge>
      </header>

      <Card className="entry-card">
        <CardHeader>
          <CardTitle>Добавить замену</CardTitle>
          <CardDescription>Укажите байк и батарею, которую установили</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="entry-form" onSubmit={addPair}>
            <div className="field">
              <label htmlFor="bike">Номер байка</label>
              <Input
              id="bike"
              value={bike}
              maxLength={128}
              onChange={(event) => setBike(event.target.value)}
              placeholder="Например, YX341T"
              />
            </div>

            <div className="field">
              <label htmlFor="battery">Номер батареи</label>
              <Input
              id="battery"
              value={battery}
              maxLength={128}
              onChange={(event) => setBattery(event.target.value)}
              placeholder="Отсканируйте или введите номер"
              />
            </div>

            <div className={scanning ? 'reader visible' : 'reader'}>
              <video ref={video} className="qr-video" muted playsInline />
            </div>

            <div className="actions">
              <Button variant="secondary" type="button" onClick={() => scanning ? void stopScan() : void startScan()}>
                <span aria-hidden="true">{scanning ? '■' : '▦'}</span>
                {scanning ? 'Остановить' : 'Сканировать'}
              </Button>
              <Button type="submit" disabled={!battery.trim() || !bike.trim() || pairs.length >= maxPairs}>
                Добавить пару <span aria-hidden="true">＋</span>
              </Button>
            </div>
          </form>
          {error && <p className="error" role="alert">{error}</p>}
          <p className="form-footnote">Можно добавить до {maxPairs} замен за одну сессию</p>
        </CardContent>
      </Card>

      <section className="list-section">
        <div className="list-head">
          <div className="list-title">
            <div>
              <h2>Список замен</h2>
              <p className="list-subtitle">Проверьте добавленные пары перед отправкой</p>
            </div>
            <Badge>{pairs.length} / {maxPairs}</Badge>
          </div>
        </div>
        {pairs.length ? (
          <div className="pairs">
            {pairs.map((pair, index) => (
              <Card className="pair-card" key={`${index}-${pair.battery}`}>
                <div className="num">{String(index + 1).padStart(2, '0')}</div>
                <div className="pair-text">
                  <strong className="pair-bike">{pair.bike}</strong>
                  <span className="pair-battery">Батарея · {pair.battery}</span>
                </div>
                <Button
                  className="remove-button"
                  variant="ghost"
                  size="icon"
                  type="button"
                  aria-label={`Удалить пару ${index + 1}`}
                  onClick={() => setPairs((current) => current.filter((_, pairIndex) => pairIndex !== index))}
                >
                  ×
                </Button>
              </Card>
            ))}
          </div>
        ) : (
          <div className="empty">
            <div>
              <span className="empty-icon" aria-hidden="true">＋</span>
              <p>Добавленные пары появятся здесь</p>
            </div>
          </div>
        )}
      </section>

      <Button className="finish" disabled={!pairs.length} onClick={finish}>
        Завершить замену <span className="finish-arrow" aria-hidden="true">→</span>
      </Button>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <Analytics />
    <SpeedInsights />
  </>,
);
