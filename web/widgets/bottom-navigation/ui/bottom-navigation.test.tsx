// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AppRoot } from '@telegram-apps/telegram-ui';
import { BottomNavigation } from './bottom-navigation';

let viewport: EventTarget & { height: number; scale: number };
beforeEach(() => {
  viewport = Object.assign(new EventTarget(), { height: 844, scale: 1 });
  vi.stubGlobal('visualViewport', viewport);
  vi.stubGlobal('innerHeight', 844);
  vi.stubGlobal('innerWidth', 390);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function open() {
  render(
    <MemoryRouter>
      <AppRoot platform="ios" appearance="light">
        <input aria-label="Editable" />
        <input aria-label="Checkbox" type="checkbox" />
        <BottomNavigation />
      </AppRoot>
    </MemoryRouter>,
  );
}
function resize(height: number) {
  act(() => {
    viewport.height = height;
    viewport.dispatchEvent(new Event('resize'));
  });
}
function navigation() {
  return screen.queryByRole('navigation', { name: 'Разделы приложения' });
}
it('hides during animated keyboard opening and restores with focus and draft intact', () => {
  open();
  const input = screen.getByLabelText('Editable');
  act(() => input.focus());
  fireEvent.change(input, { target: { value: 'YX341T' } });
  expect(navigation()).toBeTruthy();
  for (const height of [800, 750, 700, 600, 500]) resize(height);
  expect(navigation()).toBeNull();
  resize(844);
  expect(document.activeElement).toBe(input);
  expect((input as HTMLInputElement).value).toBe('YX341T');
  expect(navigation()?.classList.contains('bottom-navigation')).toBe(true);
  expect(screen.getByRole('button', { name: 'Замена' })).toBeTruthy();
});
it('waits for keyboard dismissal rather than showing immediately on blur', () => {
  open();
  const input = screen.getByLabelText('Editable');
  act(() => input.focus());
  resize(500);
  act(() => input.blur());
  expect(navigation()).toBeNull();
  resize(844);
  expect(navigation()).toBeTruthy();
});
it('does not treat ordinary resizing, checkbox focus or small height changes as a keyboard', () => {
  open();
  resize(500);
  expect(navigation()).toBeTruthy();
  resize(844);
  act(() => screen.getByLabelText('Checkbox').focus());
  resize(500);
  expect(navigation()).toBeTruthy();
  resize(844);
  act(() => screen.getByLabelText('Editable').focus());
  resize(770);
  expect(navigation()).toBeTruthy();
});
it('ignores pinch zoom and resets the baseline for orientation changes', () => {
  open();
  act(() => screen.getByLabelText('Editable').focus());
  viewport.scale = 2;
  resize(422);
  expect(navigation()).toBeTruthy();
  viewport.scale = 1;
  resize(844);
  act(() => {
    window.innerWidth = 844;
  });
  resize(390);
  expect(navigation()).toBeTruthy();
  resize(180);
  expect(navigation()).toBeNull();
  resize(390);
  expect(navigation()).toBeTruthy();
});
it('uses window resize when VisualViewport is unavailable and removes listeners on unmount', () => {
  vi.stubGlobal('visualViewport', undefined);
  open();
  act(() => screen.getByLabelText('Editable').focus());
  act(() => {
    window.innerHeight = 500;
    window.dispatchEvent(new Event('resize'));
  });
  expect(navigation()).toBeNull();
  act(() => {
    window.innerHeight = 844;
    window.dispatchEvent(new Event('resize'));
  });
  expect(navigation()).toBeTruthy();
  const remove = vi.spyOn(window, 'removeEventListener');
  cleanup();
  expect(remove).toHaveBeenCalledWith('resize', expect.any(Function));
});
