import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { SessionProvider } from '../entities/session';
import { BottomNavigation } from '../widgets/bottom-navigation';
import { initializeTelegram } from '../shared/lib/telegram';

export function AppLayout() {
  useEffect(initializeTelegram, []);
  return (
    <SessionProvider>
      <main>
        <Outlet />
        <BottomNavigation />
      </main>
      <Analytics />
      <SpeedInsights />
    </SessionProvider>
  );
}
