import { useEffect } from 'react';
import { AppRoot } from '@telegram-apps/telegram-ui';
import { Outlet, useLocation } from 'react-router';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { SessionProvider } from '../entities/session';
import { BottomNavigation } from '../widgets/bottom-navigation';
import { initializeTelegram } from '../shared/lib/telegram';

export function AppLayout() {
  const { pathname } = useLocation();
  useEffect(initializeTelegram, []);
  return <AppRoot
    platform="ios"
    className={pathname === '/replacement-2' ? 'telegram-page' : undefined}
  ><SessionProvider>
    <main><Outlet /><BottomNavigation /></main>
    <Analytics /><SpeedInsights />
  </SessionProvider></AppRoot>;
}
