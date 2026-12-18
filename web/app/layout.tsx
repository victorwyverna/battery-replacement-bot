import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { AppRoot } from '@telegram-apps/telegram-ui';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { SessionProvider } from '../entities/session';
import { BottomNavigation } from '../widgets/bottom-navigation';
import { initializeTelegram } from '../shared/lib/telegram';

export function AppLayout() {
  useEffect(initializeTelegram, []);
  return (
    <SessionProvider>
      <AppRoot appearance="light">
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
