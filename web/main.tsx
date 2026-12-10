import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import QrScanner from 'qr-scanner';
import './style.css';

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
        highlightScanRegion: true,
        returnDetailedScanResult: true,
      },
    );
    qr.setInversionMode('both');
    scanner.current = qr;

    try {
      await qr.start();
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
      <header>
        <span className="mark">⚡</span>
        <div>
          <h1>Замена батарей</h1>
          <p>Сканируйте батарею и укажите байк</p>
        </div>
      </header>

      <section className="card">
        <label htmlFor="battery">Код батареи</label>
        <div className="row">
          <input
            id="battery"
            value={battery}
            maxLength={128}
            onChange={(event) => setBattery(event.target.value)}
            placeholder="Отсканируйте или введите код"
          />
          <button
            className="scan"
            type="button"
            onClick={() => scanning ? void stopScan() : void startScan()}
          >
            {scanning ? 'Стоп' : 'Сканировать'}
          </button>
        </div>
        <div className={scanning ? 'reader visible' : 'reader'}>
          <video ref={video} className="qr-video" muted playsInline />
        </div>

        <form onSubmit={addPair}>
          <label htmlFor="bike">Номер байка</label>
          <div className="row">
            <input
              id="bike"
              value={bike}
              maxLength={128}
              onChange={(event) => setBike(event.target.value)}
              placeholder="Например, 1042"
            />
            <button className="add" disabled={!battery.trim() || !bike.trim() || pairs.length >= maxPairs}>
              Добавить
            </button>
          </div>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      <section className="list-head">
        <h2>Список замен</h2>
        <span>{pairs.length}</span>
      </section>
      {pairs.length ? (
        <section className="pairs">
          {pairs.map((pair, index) => (
            <article key={`${index}-${pair.battery}`}>
              <div className="num">{index + 1}</div>
              <div className="pair-text">
                <strong>Батарея {pair.battery}</strong>
                <small>Байк {pair.bike}</small>
              </div>
              <button
                className="remove"
                type="button"
                aria-label={`Удалить пару ${index + 1}`}
                onClick={() => setPairs((current) => current.filter((_, pairIndex) => pairIndex !== index))}
              >
                ×
              </button>
            </article>
          ))}
        </section>
      ) : (
        <div className="empty">Здесь появятся добавленные пары</div>
      )}

      <button className="finish" disabled={!pairs.length} onClick={finish}>
        Замена завершена <span>→</span>
      </button>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
