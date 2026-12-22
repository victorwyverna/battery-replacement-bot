import { useEffect, useRef, useState } from 'react';
import { setCameraZoom } from '../camera-zoom';

type ScannerState = 'closed' | 'opening' | 'preview' | 'processing';

function releaseCamera(video: HTMLVideoElement | null) {
  const stream = video?.srcObject as MediaStream | null;
  stream?.getTracks().forEach((track) => track.stop());
  if (video) video.srcObject = null;
}

export function usePhotoScanner(
  onCapture: (frame: HTMLCanvasElement, signal: AbortSignal) => Promise<void>,
  onError: (source: 'camera' | 'capture') => void,
) {
  const [state, setState] = useState<ScannerState>('closed');
  const video = useRef<HTMLVideoElement>(null);
  const photo = useRef<HTMLCanvasElement>(null);
  const reader = useRef<HTMLDivElement>(null);
  const scan = useRef<AbortController | null>(null);
  const cameraOpen = state === 'opening' || state === 'preview';

  useEffect(() => {
    const element = video.current;
    return () => {
      scan.current?.abort();
      scan.current = null;
      releaseCamera(element);
    };
  }, []);

  useEffect(() => {
    if (cameraOpen) {
      reader.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [cameraOpen]);

  function stopScan() {
    scan.current?.abort();
    scan.current = null;
    releaseCamera(video.current);
    setState('closed');
  }

  async function startScan() {
    const element = video.current;
    if (!element || scan.current) return;

    const controller = new AbortController();
    scan.current = controller;
    setState('opening');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } },
      });
      if (controller.signal.aborted) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      element.srcObject = stream;
      await setCameraZoom(stream, 2);
      if (controller.signal.aborted) return;
      await element.play();
      if (!controller.signal.aborted) setState('preview');
    } catch {
      if (controller.signal.aborted) return;
      stopScan();
      onError('camera');
    }
  }

  async function takePhoto() {
    const element = video.current;
    const frame = photo.current;
    const controller = scan.current;
    if (state !== 'preview' || !element || !frame || !controller) return;

    try {
      frame.width = element.videoWidth;
      frame.height = element.videoHeight;
      const context = frame.getContext('2d');
      if (!context || !frame.width || !frame.height) {
        throw new Error('Camera frame unavailable');
      }
      context.drawImage(element, 0, 0);
      releaseCamera(element);
      setState('processing');
      await onCapture(frame, controller.signal);
    } catch {
      if (!controller.signal.aborted) onError('capture');
    } finally {
      if (!controller.signal.aborted) stopScan();
    }
  }

  return {
    state,
    cameraOpen,
    video,
    photo,
    reader,
    startScan,
    stopScan,
    takePhoto,
  };
}
