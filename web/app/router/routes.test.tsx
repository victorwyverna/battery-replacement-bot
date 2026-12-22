// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from './routes';

const camera = vi.hoisted(() => ({
  destroy: vi.fn(),
  decode: undefined as undefined | ((result: { data: string }) => void),
}));
const ocr = vi.hoisted(() => ({
  recognize: vi.fn(),
  terminate: vi.fn(async () => {}),
}));
vi.mock('qr-scanner', () => ({
  default: class {
    constructor(_video: unknown, decode: typeof camera.decode) {
      camera.decode = decode;
    }
    start = vi.fn(async () => {});
    destroy = camera.destroy;
    setInversionMode = vi.fn();
  },
}));
vi.mock('@vercel/analytics/react', () => ({ Analytics: () => null }));
vi.mock('@vercel/speed-insights/react', () => ({ SpeedInsights: () => null }));
vi.mock('tesseract.js', () => ({
  OEM: { LSTM_ONLY: 1 },
  PSM: { SINGLE_BLOCK: '6', SPARSE_TEXT: '11' },
  createWorker: async () => ({
    recognize: ocr.recognize,
    setParameters: vi.fn(async () => {}),
    terminate: ocr.terminate,
  }),
}));
beforeEach(() => {
  // Keep fetch primitives in the same DOM realm as the router's abort signals.
  vi.stubGlobal('Request', window.Request);
  vi.stubGlobal('Response', window.Response);
  camera.destroy.mockClear();
  ocr.recognize.mockReset();
  ocr.terminate.mockClear();
  window.Telegram = {
    WebApp: {
      ready: vi.fn(),
      expand: vi.fn(),
      sendData: vi.fn(),
      onEvent: vi.fn(),
      offEvent: vi.fn(),
    },
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function open(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}
it('redirects home and preserves drafts, pairs and count data through navigation and history', async () => {
  const router = open();
  await screen.findByLabelText('Номер байка');
  expect(router.state.location.pathname).toBe('/replacement');
  fireEvent.change(screen.getByLabelText('Номер байка'), {
    target: { value: 'YX341T' },
  });
  fireEvent.click(screen.getByText('Сканировать'));
  await act(async () => camera.decode?.({ data: 'battery-1' }));
  fireEvent.click(screen.getByRole('button', { name: 'Добавить пару' }));
  fireEvent.change(screen.getByLabelText('Номер байка'), {
    target: { value: 'AB123C' },
  });
  fireEvent.click(screen.getByRole('button', { name: /^Подсчет$/ }));
  await screen.findByRole('spinbutton', { name: 'Новые рабочие' });
  for (const [index, label] of [
    'Новые рабочие',
    'Старые рабочие',
    'Новые брак',
    'Старые брак',
  ].entries()) {
    fireEvent.change(screen.getByRole('spinbutton', { name: label }), {
      target: { value: String(index) },
    });
  }
  fireEvent.click(screen.getByRole('button', { name: 'Завершить подсчет' }));
  expect(window.Telegram?.WebApp?.sendData).toHaveBeenCalledWith(
    JSON.stringify({
      type: 'count-summary',
      newWorking: 0,
      oldWorking: 1,
      newDefective: 2,
      oldDefective: 3,
    }),
  );
  await act(async () => {
    await router.navigate(-1);
  });
  expect((screen.getByLabelText('Номер байка') as HTMLInputElement).value).toBe(
    'AB123C',
  );
  expect(screen.getByText('battery-1')).toBeTruthy();
  fireEvent.click(screen.getByText('Завершить замену'));
  expect(window.Telegram?.WebApp?.sendData).toHaveBeenCalledWith(
    JSON.stringify({
      type: 'replacement-summary',
      pairs: [{ battery: 'battery-1', bike: 'YX341T' }],
    }),
  );
  await act(async () => {
    await router.navigate(1);
  });
  expect(
    screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Старые брак' })
      .value,
  ).toBe('3');
});
it('destroys the camera and ignores stale scan callbacks after leaving replacement', async () => {
  const router = open('/replacement');
  fireEvent.click(screen.getByText('Сканировать'));
  const staleDecode = camera.decode;
  await act(async () => {
    await router.navigate('/count');
  });
  expect(camera.destroy).toHaveBeenCalled();
  act(() => staleDecode?.({ data: 'stale' }));
  await act(async () => {
    await router.navigate('/replacement');
  });
  expect(
    (screen.getByLabelText('Номер батареи') as HTMLInputElement).value,
  ).toBe('');
});
it('scans, validates, removes and sends replacements', async () => {
  open('/replacement');
  fireEvent.change(screen.getByLabelText('Номер байка'), {
    target: { value: 'BAD' },
  });
  const bike = screen.getByLabelText<HTMLInputElement>('Номер байка');
  expect(bike.value).toBe('BAD');
  const battery = screen.getByLabelText<HTMLInputElement>('Номер батареи');
  expect(battery.disabled).toBe(true);

  const formPanel = screen.getByRole('region', { name: 'Замена батарей' });
  const listPanel = screen.getByRole('region', { name: 'Список замен' });
  const finish = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Завершить замену',
  });
  expect(bike.closest('.MuiPaper-root')).toBe(formPanel);
  expect(listPanel.classList.contains('MuiPaper-root')).toBe(true);
  const footer = finish.closest('.MuiPaper-root');
  expect(footer?.classList.contains('battery-page-footer')).toBe(true);
  expect(finish.disabled).toBe(true);

  fireEvent.click(screen.getByRole('button', { name: 'Сканировать' }));
  await act(async () => camera.decode?.({ data: 'battery-mui' }));
  expect(battery.value).toBe('battery-mui');
  const addPair = screen.getByRole('button', { name: 'Добавить пару' });
  fireEvent.click(addPair);
  expect(screen.getByRole('alert').textContent).toMatch(/Формат номера байка/);
  fireEvent.change(bike, { target: { value: 'YX341T' } });
  fireEvent.click(addPair);
  expect(listPanel.textContent).toContain('battery-mui');
  expect(finish.disabled).toBe(false);

  fireEvent.click(screen.getByRole('button', { name: 'Завершить замену' }));
  expect(window.Telegram?.WebApp?.sendData).toHaveBeenCalledWith(
    JSON.stringify({
      type: 'replacement-summary',
      pairs: [{ battery: 'battery-mui', bike: 'YX341T' }],
    }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Удалить пару 1' }));
  expect(screen.getByText('Добавленные пары появятся здесь')).toBeTruthy();
});
it('records manual and scanned bikes, preserves the list, and sends the remaining numbers', async () => {
  const router = open('/bikes');
  const bike = screen.getByRole<HTMLInputElement>('textbox', {
    name: 'Номер байка',
  });
  const add = screen.getByRole('button', { name: 'Добавить байк' });
  const finish = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Завершить запись',
  });
  expect(finish.disabled).toBe(true);
  expect(screen.getByText('Добавленные байки появятся тут')).toBeTruthy();

  fireEvent.change(bike, { target: { value: 'bad' } });
  fireEvent.click(add);
  expect(screen.getByRole('alert').textContent).toMatch(/Формат номера байка/);
  fireEvent.change(bike, { target: { value: 'ab456c' } });
  fireEvent.click(add);
  expect(screen.getByLabelText('Байков в списке: 1')).toBeTruthy();
  expect(screen.queryByText('Добавленные байки появятся тут')).toBeNull();

  const stop = vi.fn();
  const applyConstraints = vi.fn().mockResolvedValue(undefined);
  const track = { stop, applyConstraints };
  const stream = Object.assign(new MediaStream(), {
    getTracks: () => [track],
    getVideoTracks: () => [track],
  });
  const getUserMedia = vi.fn(async () => stream);
  vi.stubGlobal(
    'navigator',
    Object.create(window.navigator, {
      mediaDevices: { value: { getUserMedia } },
    }),
  );
  const video = screen.getByLabelText<HTMLVideoElement>(
    'Камера для номера байка',
  );
  vi.spyOn(video, 'play').mockResolvedValue(undefined);
  Object.defineProperties(video, {
    videoWidth: { value: 640 },
    videoHeight: { value: 480 },
  });
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
    getImageData: (_x: number, _y: number, width: number, height: number) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    }),
  } as unknown as CanvasRenderingContext2D);
  fireEvent.click(screen.getByRole('button', { name: 'Сканировать' }));
  const takePhoto = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Сделать снимок',
  });
  expect(takePhoto.disabled).toBe(true);
  await waitFor(() => expect(takePhoto.disabled).toBe(false));
  expect(getUserMedia).toHaveBeenCalledWith({
    audio: false,
    video: { facingMode: { ideal: 'environment' } },
  });
  expect(video.srcObject).toBe(stream);
  expect(applyConstraints).toHaveBeenCalledWith({ advanced: [{ zoom: 2 }] });
  ocr.recognize
    .mockResolvedValueOnce({ data: { text: 'XBO\n\n66EE' } })
    .mockResolvedValueOnce({ data: { text: 'XB\n\nO66E' } });
  fireEvent.click(takePhoto);
  expect(drawImage).toHaveBeenCalledWith(video, 0, 0);
  expect(stop).toHaveBeenCalledOnce();
  expect(screen.getByRole('status').textContent).toBe('Распознаём номер…');
  await waitFor(() => expect(bike.value).toBe('XB066E'));
  const [fullFrame] = ocr.recognize.mock.calls[0];
  const [center] = ocr.recognize.mock.calls[1];
  expect(center).not.toBe(fullFrame);
  expect(center).toMatchObject({ width: 384, height: 288 });
  expect(drawImage).toHaveBeenNthCalledWith(
    3,
    fullFrame,
    128,
    120,
    384,
    288,
    0,
    0,
    384,
    288,
  );
  expect(ocr.terminate).toHaveBeenCalledOnce();

  let finishCanceledScan!: (result: { data: { text: string } }) => void;
  ocr.recognize.mockReturnValueOnce(
    new Promise((resolve) => {
      finishCanceledScan = resolve;
    }),
  );
  applyConstraints.mockRejectedValueOnce(new Error('Zoom unsupported'));
  fireEvent.click(screen.getByRole('button', { name: 'Сканировать' }));
  const retryPhoto = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Сделать снимок',
  });
  await waitFor(() => expect(retryPhoto.disabled).toBe(false));
  fireEvent.click(retryPhoto);
  await waitFor(() => expect(ocr.recognize).toHaveBeenCalledTimes(3));
  fireEvent.click(
    screen.getByRole('button', { name: 'Отменить распознавание' }),
  );
  await waitFor(() => expect(ocr.terminate).toHaveBeenCalledTimes(2));
  await act(async () => finishCanceledScan({ data: { text: 'AB123C' } }));
  expect(screen.queryByRole('status')).toBeNull();
  expect(bike.value).toBe('XB066E');

  fireEvent.click(screen.getByRole('button', { name: 'Добавить байк' }));
  expect(screen.getByLabelText('Байков в списке: 2')).toBeTruthy();

  await act(async () => {
    await router.navigate('/count');
    await router.navigate('/bikes');
  });
  fireEvent.click(screen.getByRole('button', { name: 'Удалить байк AB456C' }));
  expect(screen.getByLabelText('Байков в списке: 1')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Завершить запись' }));
  expect(window.Telegram?.WebApp?.sendData).toHaveBeenCalledWith(
    JSON.stringify({ type: 'bikes-summary', bikes: ['XB066E'] }),
  );
});
it('releases the bike camera if permission resolves after leaving the page', async () => {
  const router = open('/bikes');
  const stop = vi.fn();
  let grantCamera!: (stream: {
    getTracks: () => { stop: typeof stop }[];
  }) => void;
  const permission = new Promise<typeof stream>((resolve) => {
    grantCamera = resolve;
  });
  const stream = { getTracks: () => [{ stop }] };
  vi.stubGlobal(
    'navigator',
    Object.create(window.navigator, {
      mediaDevices: { value: { getUserMedia: () => permission } },
    }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Сканировать' }));
  await act(async () => {
    await router.navigate('/count');
  });
  await act(async () => grantCamera(stream));
  expect(stop).toHaveBeenCalledOnce();
});
it.each([
  ['/replacement', 'Замена'],
  ['/count', 'Подсчет'],
  ['/bikes', 'Байки'],
])('marks the navigation button for %s as current', (path, label) => {
  open(path);
  expect(
    screen.getByRole('button', { name: label }).getAttribute('aria-current'),
  ).toBe('page');
  expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  expect(
    within(screen.getByRole('navigation')).getAllByRole('button'),
  ).toHaveLength(3);
});
it('shows a recovery link for unknown URLs', async () => {
  const router = open('/missing');
  expect(screen.getByText('Страница не найдена')).toBeTruthy();
  fireEvent.click(screen.getByText('Вернуться к замене'));
  await waitFor(() =>
    expect(router.state.location.pathname).toBe('/replacement'),
  );
});

it('follows Telegram appearance changes and unsubscribes on unmount', () => {
  const telegram = window.Telegram!.WebApp!;
  telegram.colorScheme = 'dark';
  const onEvent = vi.fn();
  const offEvent = vi.fn();
  telegram.onEvent = onEvent;
  telegram.offEvent = offEvent;
  open('/count');
  expect(
    document.querySelector('.app-root')?.getAttribute('data-appearance'),
  ).toBe('dark');
  const [event, update] = onEvent.mock.calls[0];
  expect(event).toBe('themeChanged');
  act(() => {
    telegram.colorScheme = 'light';
    for (const [, listener] of onEvent.mock.calls) listener();
  });
  expect(
    document.querySelector('.app-root')?.getAttribute('data-appearance'),
  ).toBe('light');
  cleanup();
  expect(offEvent).toHaveBeenCalledWith('themeChanged', update);
});

it('follows system appearance outside Telegram and removes the listener', () => {
  const originalTelegram = window.Telegram;
  const originalMatchMedia = window.matchMedia;
  const media = {
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  window.Telegram = undefined;
  window.matchMedia = vi.fn(() => media as unknown as MediaQueryList);
  try {
    open('/replacement');
    expect(
      document.querySelector('.app-root')?.getAttribute('data-appearance'),
    ).toBe('dark');
    const [event, update] = media.addEventListener.mock.calls[0];
    expect(event).toBe('change');
    act(() => {
      media.matches = false;
      for (const [, listener] of media.addEventListener.mock.calls) listener();
    });
    expect(
      document.querySelector('.app-root')?.getAttribute('data-appearance'),
    ).toBe('light');
    cleanup();
    expect(media.removeEventListener).toHaveBeenCalledWith('change', update);
  } finally {
    window.Telegram = originalTelegram;
    window.matchMedia = originalMatchMedia;
  }
});

it('uses the shared Paper layout and native constraints for battery counts', () => {
  open('/count');
  const panel = screen.getByRole('region', { name: 'Подсчет батарей' });
  const button = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Завершить подсчет',
  });
  const fields = screen.getAllByRole<HTMLInputElement>('spinbutton');

  expect(panel.classList.contains('MuiPaper-root')).toBe(true);
  expect(button.closest('.battery-page-footer')).toBeTruthy();
  expect(button.disabled).toBe(true);
  expect(fields).toHaveLength(4);
  for (const field of fields) {
    expect(field.closest('.MuiOutlinedInput-root')).toBeTruthy();
    expect(field.closest('section')).toBe(panel);
    expect(field.form).toBe(button.form);
    expect(field.required).toBe(true);
    fireEvent.change(field, { target: { value: '0' } });
  }
  expect(button.disabled).toBe(false);
  fireEvent.change(fields[0], { target: { value: '-1' } });
  expect(fields[0].validity.rangeUnderflow).toBe(true);
  fireEvent.change(fields[0], { target: { value: '1.5' } });
  expect(fields[0].validity.stepMismatch).toBe(true);
});

it.each(['/replacement', '/count'])(
  'preserves fields through repeated Telegram theme changes on %s',
  (path) => {
    const telegram = window.Telegram!.WebApp!;
    telegram.colorScheme = 'light';
    open(path);
    const name = path === '/count' ? 'Новые рабочие' : 'Номер байка';
    const role = path === '/count' ? 'spinbutton' : 'textbox';
    const value = path === '/count' ? '12' : 'YX341T';
    fireEvent.change(screen.getByRole(role, { name }), { target: { value } });
    // Dark and night both report dark; themeChanged still fires between them.
    for (const appearance of ['dark', 'dark', 'light', 'dark'] as const) {
      act(() => {
        telegram.colorScheme = appearance;
        for (const [, listener] of vi.mocked(telegram.onEvent!).mock.calls)
          listener();
      });
      const root = document.querySelector('.app-root')!;
      expect(root.getAttribute('data-appearance')).toBe(appearance);
      expect(screen.getByRole<HTMLInputElement>(role, { name }).value).toBe(
        value,
      );
      if (path === '/replacement') {
        expect(
          (screen.getByLabelText('Номер батареи') as HTMLInputElement).disabled,
        ).toBe(true);
      }
    }
  },
);
