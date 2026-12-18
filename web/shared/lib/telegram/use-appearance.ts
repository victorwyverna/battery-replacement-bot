import { useEffect, useState } from 'react';

type Appearance = 'light' | 'dark';

function getAppearance(): Appearance {
  return (
    window.Telegram?.WebApp?.colorScheme ??
    (window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light')
  );
}

export function useAppearance() {
  const [appearance, setAppearance] = useState(getAppearance);

  useEffect(() => {
    const telegram = window.Telegram?.WebApp;
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const update = () => setAppearance(getAppearance());
    telegram?.onEvent?.('themeChanged', update);
    media?.addEventListener('change', update);
    update();
    return () => {
      telegram?.offEvent?.('themeChanged', update);
      media?.removeEventListener('change', update);
    };
  }, []);

  return appearance;
}
