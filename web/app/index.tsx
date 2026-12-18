import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { routes } from './router/routes';
import '@telegram-apps/telegram-ui/dist/styles.css';
import './styles/index.css';

const router = createBrowserRouter(routes);
export function App() {
  return <RouterProvider router={router} />;
}
