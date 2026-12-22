import MuiBottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import { useLocation, useNavigate } from 'react-router';

const sections = [
  { path: '/replacement', label: 'Замена', icon: 'app-icon-power' },
  { path: '/count', label: 'Подсчет', icon: 'app-icon-actions' },
  { path: '/bikes', label: 'Байки', icon: 'app-icon-bike' },
];

export function BottomNavigation() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <MuiBottomNavigation
      component="nav"
      className="bottom-navigation"
      aria-label="Разделы приложения"
      showLabels
      value={pathname}
      onChange={(_, path: string) => void navigate(path)}
    >
      {sections.map(({ path, label, icon }) => (
        <BottomNavigationAction
          key={path}
          value={path}
          label={label}
          icon={<span aria-hidden="true" className={`app-icon ${icon}`} />}
          aria-current={pathname === path ? 'page' : undefined}
        />
      ))}
    </MuiBottomNavigation>
  );
}
