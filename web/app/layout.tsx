import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { AppRoot } from '@telegram-apps/telegram-ui';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { SessionProvider } from '../entities/session';
import { BottomNavigation } from '../widgets/bottom-navigation';
import { initializeTelegram } from '../shared/lib/telegram';
import { useAppearance } from '../shared/lib/telegram/use-appearance';

export function AppLayout() {
  const appearance = useAppearance();
  useEffect(initializeTelegram, []);
  return (
    <SessionProvider>
      <AppRoot
        className="app-root"
        appearance={appearance}
        data-appearance={appearance}
      >
        <main>
          <Outlet />
          <BottomNavigation />
        </main>
      </AppRoot>
      <Analytics />
      <SpeedInsights />
    </SessionProvider>
  );
}
