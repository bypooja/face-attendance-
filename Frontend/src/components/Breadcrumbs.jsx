/**
 * Breadcrumbs.jsx - Navigation Breadcrumb Component
 * 
 * Displays breadcrumb navigation using Tailwind CSS.
 * 
 * @module components/Breadcrumbs
 */

import { useLocation, Link } from 'react-router-dom';

// Route display name mapping
const pathDisplayNames = {
  dashboard: 'Dashboard',
  employees: 'Employees',
  attendance: 'Attendance',
  cameras: 'Cameras',
  unknown: 'Unknown',
  alerts: 'Alerts',
  settings: 'Settings'
};

const Breadcrumbs = () => {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter(x => x);

  return (
    <nav className="flex items-center flex-wrap gap-1 mb-6 text-sm" aria-label="Breadcrumb navigation">
      {/* Home Link */}
      <Link 
        to="/" 
        className="text-muted hover:text-primary-500 transition-colors duration-150 py-1"
      >
        Home
      </Link>

      {/* Dynamic Path Segments */}
      {pathnames.map((pathname, index) => {
        const isLast = index === pathnames.length - 1;
        const path = `/${pathnames.slice(0, index + 1).join('/')}`;
        const displayName = pathDisplayNames[pathname] || pathname;

        return (
          <span key={path} className="flex items-center gap-1">
            {/* Separator */}
            <span className="text-muted opacity-50 mx-1" aria-hidden="true">/</span>

            {isLast ? (
              // Current page - not clickable
              <span 
                className="font-medium" 
                style={{ color: 'var(--color-text)' }}
                aria-current="page"
              >
                {displayName}
              </span>
            ) : (
              // Parent page - clickable
              <Link 
                to={path} 
                className="text-muted hover:text-primary-500 transition-colors duration-150"
              >
                {displayName}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
};

export default Breadcrumbs;
