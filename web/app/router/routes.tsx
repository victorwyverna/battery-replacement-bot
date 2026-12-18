import { Navigate, type RouteObject } from 'react-router';
import { AppLayout } from '../layout';
import { ReplacementPage } from '../../pages/replacement';
import { ReplacementTwoPage } from '../../pages/replacement-2';
import { BatteryCountPage } from '../../pages/count';
import { PlaceholderPage } from '../../pages/placeholder';
import { NotFoundPage } from '../../pages/not-found';

export const routes: RouteObject[] = [{
  Component: AppLayout,
  children: [
    { index: true, element: <Navigate to="/replacement" replace /> },
    { path: 'replacement', Component: ReplacementPage },
    { path: 'count', Component: BatteryCountPage },
    { path: 'replacement-2', Component: ReplacementTwoPage },
    { path: 'count-2', Component: PlaceholderPage },
    { path: '*', Component: NotFoundPage },
  ],
}];
