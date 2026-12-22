import { Navigate, type RouteObject } from 'react-router';
import { AppLayout } from '../layout';
import { ReplacementPage } from '../../pages/replacement';
import { BatteryCountPage } from '../../pages/count';
import { BikesPage } from '../../pages/bikes';
import { NotFoundPage } from '../../pages/not-found';

export const routes: RouteObject[] = [
  {
    Component: AppLayout,
    children: [
      { index: true, element: <Navigate to="/replacement" replace /> },
      { path: 'replacement', Component: ReplacementPage },
      {
        path: 'replacement-mui',
        element: <Navigate to="/replacement" replace />,
      },
      { path: 'count', Component: BatteryCountPage },
      { path: 'bikes', Component: BikesPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
];
