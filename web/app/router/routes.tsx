import { Navigate, type RouteObject } from 'react-router';
import { AppLayout } from '../layout';
import { ReplacementPage } from '../../pages/replacement';
import { MuiReplacementPage } from '../../pages/replacement-mui';
import { BatteryCountPage } from '../../pages/count';
import { NotFoundPage } from '../../pages/not-found';

export const routes: RouteObject[] = [
  {
    Component: AppLayout,
    children: [
      { index: true, element: <Navigate to="/replacement" replace /> },
      { path: 'replacement', Component: ReplacementPage },
      { path: 'replacement-mui', Component: MuiReplacementPage },
      { path: 'count', Component: BatteryCountPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
];
