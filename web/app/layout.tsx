import { useEffect } from 'react';
import { Outlet } from 'react-router';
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
      <div className="app-root" data-appearance={appearance}>
        <main>
          <Outlet />
          <BottomNavigation />
        </main>
      </div>
      <Analytics />
      <SpeedInsights />
    </SessionProvider>
  );
}
