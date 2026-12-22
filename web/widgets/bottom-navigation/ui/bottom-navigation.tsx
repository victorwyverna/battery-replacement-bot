import { Tabbar } from '@telegram-apps/telegram-ui';
import { useLocation, useNavigate } from 'react-router';

export function BottomNavigation() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <Tabbar
      className="bottom-navigation"
      role="navigation"
      aria-label="Разделы приложения"
    >
      <Tabbar.Item
        text="Замена"
        selected={pathname === '/replacement'}
        aria-current={pathname === '/replacement' ? 'page' : undefined}
        onClick={() => void navigate('/replacement')}
      >
        <span aria-hidden="true" className="app-icon app-icon-power" />
      </Tabbar.Item>
      <Tabbar.Item
        text="Замена MUI"
        selected={pathname === '/replacement-mui'}
        aria-current={pathname === '/replacement-mui' ? 'page' : undefined}
        onClick={() => void navigate('/replacement-mui')}
      >
        <span aria-hidden="true" className="app-icon app-icon-power" />
      </Tabbar.Item>
      <Tabbar.Item
        text="Подсчет"
        selected={pathname === '/count'}
        aria-current={pathname === '/count' ? 'page' : undefined}
        onClick={() => void navigate('/count')}
      >
        <span aria-hidden="true" className="app-icon app-icon-actions" />
      </Tabbar.Item>
    </Tabbar>
  );
}
