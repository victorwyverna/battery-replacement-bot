import { useEffect, useRef, useState } from 'react';
import QrScanner from 'qr-scanner';

export function useQrScanner(
  onScan: (value: string) => void,
  onError: (value: string) => void,
) {
  const [scanning, setScanning] = useState(false);
  const video = useRef<HTMLVideoElement | null>(null);
  const reader = useRef<HTMLDivElement | null>(null);
  const scanner = useRef<QrScanner | null>(null);
  const scanGeneration = useRef(0);

  useEffect(() => {
    return () => {
      scanGeneration.current += 1;
      scanner.current?.destroy();
      scanner.current = null;
    };
  }, []);

  useEffect(() => {
    if (scanning)
      reader.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [scanning]);

  function stopScan() {
    scanGeneration.current += 1;
    scanner.current?.destroy();
    scanner.current = null;
    setScanning(false);
  }

  async function startScan() {
    const videoElement = video.current;
    if (!videoElement) return;

    onError('');
    setScanning(true);
    const generation = ++scanGeneration.current;
    const qr = new QrScanner(
      videoElement,
      (result) => {
        if (generation !== scanGeneration.current) return;
        scanGeneration.current += 1;
        onScan(result.data.trim());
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
          const downScaledHeight = Math.round(
            (downScaledWidth * height) / width,
          );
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
      const track = (
        videoElement.srcObject as MediaStream | null
      )?.getVideoTracks()[0];
      if (track) {
        try {
          await track.applyConstraints({
            advanced: [{ zoom: 3 } as MediaTrackConstraintSet],
          });
        } catch {
          // Zoom is optional and is not supported by every browser or camera.
        }
      }
    } catch {
      qr.destroy();
      if (scanner.current === qr) scanner.current = null;
      if (generation === scanGeneration.current) {
        setScanning(false);
        onError(
          'Не удалось открыть камеру. Разрешите доступ и отсканируйте QR-код на батарее.',
        );
      }
    }
  }

  return { scanning, video, reader, startScan, stopScan };
}
