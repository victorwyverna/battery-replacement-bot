import { NavLink } from 'react-router';

export function BottomNavigation() {
  return (
    <nav className="bottom-nav" aria-label="Разделы приложения">
      <NavLink
        className={({ isActive }) =>
          isActive ? 'nav-item active' : 'nav-item'
        }
        to="/replacement"
        end
      >
        <svg
          aria-hidden="true"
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
        <span>Замена</span>
      </NavLink>
      <NavLink
        className={({ isActive }) =>
          isActive ? 'nav-item active' : 'nav-item'
        }
        to="/count"
        end
      >
        <svg
          aria-hidden="true"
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
        <span>Подсчет</span>
      </NavLink>
      <NavLink
        className={({ isActive }) =>
          isActive ? 'nav-item active' : 'nav-item'
        }
        to="/replacement-2"
        end
      >
        <svg
          aria-hidden="true"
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
        <span>Замена 2</span>
      </NavLink>
      <NavLink
        className={({ isActive }) =>
          isActive ? 'nav-item active' : 'nav-item'
        }
        to="/count-2"
        end
      >
        <svg
          aria-hidden="true"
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
        <span>Подсчет 2</span>
      </NavLink>
    </nav>
  );
}
