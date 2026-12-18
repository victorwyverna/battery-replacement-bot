// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from './routes';
import { AppRoot, Input } from '@telegram-apps/telegram-ui';
import { SessionProvider } from '../../entities/session';
import { Replacement } from '../../features/replace-battery/ui/replacement';

const camera = vi.hoisted(() => ({
  destroy: vi.fn(),
  decode: undefined as undefined | ((result: { data: string }) => void),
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
beforeEach(() => {
  // Keep fetch primitives in the same DOM realm as the router's abort signals.
  vi.stubGlobal('Request', window.Request);
  vi.stubGlobal('Response', window.Response);
  camera.destroy.mockClear();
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
  await screen.findByLabelText('Новые рабочие');
  for (const [index, label] of [
    'Новые рабочие',
    'Старые рабочие',
    'Новые брак',
    'Старые брак',
  ].entries()) {
    fireEvent.change(screen.getByLabelText(label), {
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
  expect((screen.getByLabelText('Старые брак') as HTMLInputElement).value).toBe(
    '3',
  );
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
it.each([
  ['/replacement', 'Замена'],
  ['/count', 'Подсчет'],
])('marks the navigation button for %s as current', (path, label) => {
  open(path);
  expect(
    screen.getByRole('button', { name: label }).getAttribute('aria-current'),
  ).toBe('page');
  expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
});
it('shows a recovery link for unknown URLs', async () => {
  const router = open('/missing');
  expect(screen.getByText('Страница не найдена')).toBeTruthy();
  fireEvent.click(screen.getByText('Вернуться к замене'));
  await waitFor(() =>
    expect(router.state.location.pathname).toBe('/replacement'),
  );
});

it.each([
  ['ios', 'light'],
  ['base', 'light'],
  ['ios', 'dark'],
  ['base', 'dark'],
] as const)(
  'uses native library headers, appearance and field states on %s in %s',
  async (platform, appearance) => {
    render(
      <AppRoot platform={platform} appearance={appearance}>
        <SessionProvider>
          <Replacement />
        </SessionProvider>
      </AppRoot>,
    );
    render(
      <AppRoot
        platform="base"
        appearance={appearance}
        data-testid="reference-root"
      >
        <Input header="Reference" aria-label="Reference" />
        <Input
          header="Disabled reference"
          aria-label="Disabled reference"
          disabled
        />
        <Input
          header="Error reference"
          aria-label="Error reference"
          status="error"
        />
      </AppRoot>,
    );
    const fieldsRoot = document.querySelector('.replacement-fields')!;
    for (const name of screen.getByTestId('reference-root').classList) {
      expect(fieldsRoot.classList.contains(name)).toBe(true);
    }
    const bike = screen.getByLabelText('Номер байка');
    const reference = screen.getByLabelText('Reference');
    const wrapper = (input: HTMLElement) => input.parentElement!.parentElement!;
    const bikeHeader = screen.getByText('Номер байка');
    const referenceHeader = screen.getByText('Reference');
    expect(bikeHeader.tagName).toBe(referenceHeader.tagName);
    expect(bikeHeader.className).toBe(referenceHeader.className);
    expect(wrapper(bike).className).toBe(wrapper(reference).className);
    expect(wrapper(screen.getByLabelText('Номер батареи')).className).toBe(
      wrapper(screen.getByLabelText('Disabled reference')).className,
    );
    fireEvent.focus(bike);
    fireEvent.focus(reference);
    expect(wrapper(bike).className).toBe(wrapper(reference).className);
    fireEvent.blur(bike);
    fireEvent.blur(reference);
    expect(wrapper(bike).className).toBe(wrapper(reference).className);
    fireEvent.click(screen.getByText('Сканировать'));
    await act(async () => camera.decode?.({ data: 'battery-1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Добавить пару' }));
    expect(bike.getAttribute('aria-invalid')).toBe('true');
    expect(wrapper(bike).className).toBe(
      wrapper(screen.getByLabelText('Error reference')).className,
    );
  },
);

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

it.each(['light', 'dark'] as const)(
  'inherits %s appearance in count fields',
  (appearance) => {
    window.Telegram!.WebApp!.colorScheme = appearance;
    open('/count');
    const root = document.querySelector('.app-root')!;
    const fields = document.querySelector('.count-fields')!;
    for (const name of root.classList) {
      if (name !== 'app-root')
        expect(fields.classList.contains(name)).toBe(true);
    }
  },
);

it.each(['/replacement', '/count'])(
  'keeps form colors in sync when the system theme changes on %s',
  (path) => {
    const media = {
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    const originalTelegram = window.Telegram;
    const originalMatchMedia = window.matchMedia;
    window.Telegram = undefined;
    window.matchMedia = vi.fn(() => media as unknown as MediaQueryList);
    try {
      open(path);
      const root = document.querySelector('.app-root')!;
      const fields = document.querySelector(
        '.replacement-fields, .count-fields',
      )!;
      for (const matches of [true, false, true]) {
        act(() => {
          media.matches = matches;
          for (const [, listener] of media.addEventListener.mock.calls)
            listener();
        });
        for (const name of root.classList) {
          if (name !== 'app-root')
            expect(fields.classList.contains(name)).toBe(true);
        }
        expect(fields.classList.length).toBe(root.classList.length);
      }
    } finally {
      cleanup();
      window.Telegram = originalTelegram;
      window.matchMedia = originalMatchMedia;
    }
  },
);

it.each(['/replacement', '/count'])(
  'preserves fields through repeated Telegram theme changes on %s',
  (path) => {
    const telegram = window.Telegram!.WebApp!;
    telegram.colorScheme = 'light';
    open(path);
    const name = path === '/count' ? 'Новые рабочие' : 'Номер байка';
    const value = path === '/count' ? '12' : 'YX341T';
    fireEvent.change(screen.getByLabelText(name), { target: { value } });
    // Dark and night both report dark; themeChanged still fires between them.
    for (const appearance of ['dark', 'dark', 'light', 'dark'] as const) {
      act(() => {
        telegram.colorScheme = appearance;
        for (const [, listener] of vi.mocked(telegram.onEvent!).mock.calls)
          listener();
      });
      const root = document.querySelector('.app-root')!;
      const fields = document.querySelector(
        '.replacement-fields, .count-fields',
      )!;
      expect(root.getAttribute('data-appearance')).toBe(appearance);
      for (const name of root.classList) {
        if (name !== 'app-root')
          expect(fields.classList.contains(name)).toBe(true);
      }
      expect((screen.getByLabelText(name) as HTMLInputElement).value).toBe(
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
