import { Tabbar } from '@telegram-apps/telegram-ui';
import { useLocation, useNavigate } from 'react-router';

export function BottomNavigation() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <Tabbar role="navigation" aria-label="Разделы приложения">
      <Tabbar.Item
        text="Замена"
        selected={pathname === '/replacement'}
        aria-current={pathname === '/replacement' ? 'page' : undefined}
        onClick={() => void navigate('/replacement')}
      >
        <svg
          aria-hidden="true"
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="7" width="17" height="10" rx="2" />
          <path d="M21 10v4M7 10v4m4-4v4m4-4v4" />
        </svg>
      </Tabbar.Item>
      <Tabbar.Item
        text="Подсчет"
        selected={pathname === '/count'}
        aria-current={pathname === '/count' ? 'page' : undefined}
        onClick={() => void navigate('/count')}
      >
        <svg
          aria-hidden="true"
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 4h14v16H5zM8 8h8M8 12h5M8 16h3" />
          <path d="m15 15 1.5 1.5L20 13" />
        </svg>
      </Tabbar.Item>
      <Tabbar.Item
        text="Замена 2"
        selected={pathname === '/replacement-2'}
        aria-current={pathname === '/replacement-2' ? 'page' : undefined}
        onClick={() => void navigate('/replacement-2')}
      >
        <svg
          aria-hidden="true"
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="7" width="17" height="10" rx="2" />
          <path d="M21 10v4M7 10v4m4-4v4m4-4v4" />
        </svg>
      </Tabbar.Item>
      <Tabbar.Item
        text="Подсчет 2"
        selected={pathname === '/count-2'}
        aria-current={pathname === '/count-2' ? 'page' : undefined}
        onClick={() => void navigate('/count-2')}
      >
        <svg
          aria-hidden="true"
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 4h14v16H5zM8 8h8M8 12h5M8 16h3" />
          <path d="m15 15 1.5 1.5L20 13" />
        </svg>
      </Tabbar.Item>
    </Tabbar>
  );
}
