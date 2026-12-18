declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        colorScheme?: 'light' | 'dark';
        onEvent?: (event: 'themeChanged', callback: () => void) => void;
        offEvent?: (event: 'themeChanged', callback: () => void) => void;
        ready: () => void;
        expand: () => void;
        sendData: (data: string) => void;
      };
    };
  }
}

export function initializeTelegram() {
  window.Telegram?.WebApp?.ready();
  window.Telegram?.WebApp?.expand();
}
export function sendTelegramData(data: string): string | undefined {
  const telegram = window.Telegram?.WebApp;
  if (!telegram)
    return 'Откройте страницу через Telegram, чтобы отправить итог в чат.';
  telegram.sendData(data);
}
