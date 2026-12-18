// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from './routes';

const camera = vi.hoisted(() => ({ destroy: vi.fn(), decode: undefined as undefined | ((result: { data: string }) => void) }));
vi.mock('qr-scanner', () => ({ default: class {
  constructor(_video: unknown, decode: typeof camera.decode) { camera.decode = decode; }
  start = vi.fn(async () => {});
  destroy = camera.destroy;
  setInversionMode = vi.fn();
} }));
vi.mock('@vercel/analytics/react', () => ({ Analytics: () => null }));
vi.mock('@vercel/speed-insights/react', () => ({ SpeedInsights: () => null }));
beforeEach(() => {
  // Keep fetch primitives in the same DOM realm as the router's abort signals.
  vi.stubGlobal('Request', window.Request);
  vi.stubGlobal('Response', window.Response);
  camera.destroy.mockClear();
  Element.prototype.scrollIntoView = vi.fn();
  window.Telegram = { WebApp: Object.assign(
    { ready: vi.fn(), expand: vi.fn(), sendData: vi.fn() },
    { onEvent: vi.fn(), offEvent: vi.fn(), colorScheme: 'light', platform: 'android' },
  ) };
});
afterEach(cleanup);
function open(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}
it('redirects home and preserves drafts, pairs and count data through navigation and history', async () => {
  const router = open();
  await screen.findByLabelText('Номер байка');
  expect(router.state.location.pathname).toBe('/replacement');
  fireEvent.change(screen.getByLabelText('Номер байка'), { target: { value: 'YX341T' } });
  fireEvent.click(screen.getByText('Сканировать'));
  await act(async () => camera.decode?.({ data: 'battery-1' }));
  fireEvent.click(screen.getByText('Добавить пару'));
  fireEvent.change(screen.getByLabelText('Номер байка'), { target: { value: 'AB123C' } });
  fireEvent.click(screen.getByRole('link', { name: /^Подсчет$/ }));
  await screen.findByLabelText('Новые рабочие');
  for (const [index, label] of ['Новые рабочие', 'Старые рабочие', 'Новые брак', 'Старые брак'].entries()) {
    fireEvent.change(screen.getByLabelText(label), { target: { value: String(index) } });
  }
  fireEvent.click(screen.getByText('Завершить подсчет'));
  expect(window.Telegram?.WebApp?.sendData).toHaveBeenCalledWith(JSON.stringify({ type: 'count-summary', newWorking: 0, oldWorking: 1, newDefective: 2, oldDefective: 3 }));
  await act(async () => { await router.navigate(-1); });
  expect((screen.getByLabelText('Номер байка') as HTMLInputElement).value).toBe('AB123C');
  expect(screen.getByText('battery-1')).toBeTruthy();
  fireEvent.click(screen.getByText('Завершить замену'));
  expect(window.Telegram?.WebApp?.sendData).toHaveBeenCalledWith(JSON.stringify({ type: 'replacement-summary', pairs: [{ battery: 'battery-1', bike: 'YX341T' }] }));
  await act(async () => { await router.navigate(1); });
  expect((screen.getByLabelText('Старые брак') as HTMLInputElement).value).toBe('3');
});
it('destroys the camera and ignores stale scan callbacks after leaving replacement', async () => {
  const router = open('/replacement');
  fireEvent.click(screen.getByText('Сканировать'));
  const staleDecode = camera.decode;
  await act(async () => { await router.navigate('/count'); });
  expect(camera.destroy).toHaveBeenCalled();
  act(() => staleDecode?.({ data: 'stale' }));
  await act(async () => { await router.navigate('/replacement'); });
  expect((screen.getByLabelText('Номер батареи') as HTMLInputElement).value).toBe('');
});
it.each(['/replacement-2', '/count-2'])('keeps reserved route %s and active navigation', (path) => {
  open(path);
  expect(document.querySelector('[aria-current="page"]')?.getAttribute('href')).toBe(path);
});
it('shares one Telegram UI theme subscription across the layout and replacement page', async () => {
  const router = open('/replacement-2');
  const telegram = window.Telegram!.WebApp!;
  const subscriptions = vi.mocked((telegram as typeof telegram & { onEvent: ReturnType<typeof vi.fn> }).onEvent);
  const themeSubscriptions = subscriptions.mock.calls.filter(([event]) => event === 'themeChanged');
  expect(themeSubscriptions).toHaveLength(1);
  const root = document.querySelector('.telegram-page')!;
  const lightClasses = root.className;
  act(() => {
    Object.assign(telegram, { colorScheme: 'dark' });
    themeSubscriptions[0][1]();
  });
  expect(root.className).not.toBe(lightClasses);
  act(() => {
    Object.assign(telegram, { colorScheme: 'light' });
    themeSubscriptions[0][1]();
  });
  expect(root.className).toBe(lightClasses);
  const bike = screen.getByRole('textbox', { name: 'Номер байка' }) as HTMLInputElement;
  fireEvent.change(bike, { target: { value: 'YX341T' } });
  expect(bike.value).toBe('YX341T');
  await act(async () => { await router.navigate('/count-2'); });
  await act(async () => { await router.navigate('/replacement-2'); });
  expect(subscriptions.mock.calls.filter(([event]) => event === 'themeChanged')).toHaveLength(1);
  cleanup();
  expect((telegram as typeof telegram & { offEvent: ReturnType<typeof vi.fn> }).offEvent)
    .toHaveBeenCalledWith('themeChanged', themeSubscriptions[0][1]);
});
it('shows a recovery link for unknown URLs', async () => {
  const router = open('/missing');
  expect(screen.getByText('Страница не найдена')).toBeTruthy();
  fireEvent.click(screen.getByText('Вернуться к замене'));
  await waitFor(() => expect(router.state.location.pathname).toBe('/replacement'));
});
