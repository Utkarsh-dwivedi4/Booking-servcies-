import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Palette, Search, Settings } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { getTodayISTLabel } from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';

const ROUTE_META = {
  '/': { title: 'Fleet Overview', breadcrumb: 'Operations · Overview' },
  '/vehicles': { title: 'Fleet Management', breadcrumb: 'Operations · Fleet' },
  '/availability': { title: 'Vehicle Availability', breadcrumb: 'Operations · Availability' },
  '/bookings': { title: 'Booking Management', breadcrumb: 'Operations · Bookings' },
  '/operations': { title: 'Rental Operations', breadcrumb: 'Operations · Lifecycle' },
  '/maintenance': { title: 'Vehicle Maintenance', breadcrumb: 'Management · Maintenance' },
  '/customers': { title: 'Customer Directory', breadcrumb: 'Management · Customers' },
  '/analytics': { title: 'Reports & Analytics', breadcrumb: 'Management · Analytics' },
  '/notifications': { title: 'Operational Alerts', breadcrumb: 'System · Notifications' },
  '/settings': { title: 'Platform Settings', breadcrumb: 'System · Settings' },
};

export default function Topbar({ onOpenMobile, globalSearch, onGlobalSearchChange }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { theme, setTheme, themes } = useTheme();
  const { user, logout } = useAuth();
  const [themeOpen, setThemeOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const themeRef = useRef(null);
  const userRef = useRef(null);

  const meta = ROUTE_META[pathname] || { title: 'DriveEase', breadcrumb: 'Fleet Operations' };
  const initials = user?.username?.[0]?.toUpperCase() || 'U';

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && globalSearch.trim()) {
      navigate(`/vehicles?q=${encodeURIComponent(globalSearch.trim())}`);
    }
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (themeRef.current && !themeRef.current.contains(e.target)) setThemeOpen(false);
      if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-only"
          aria-label="Open navigation menu"
          onClick={onOpenMobile}
        >
          <Menu size={18} />
        </button>
        <div className="topbar-title-group">
          <span className="topbar-breadcrumb">{meta.breadcrumb}</span>
          <span className="topbar-title">{meta.title}</span>
        </div>
      </div>

      <div className="topbar-right">
        <div className="topbar-search">
          <Search size={14} />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => onGlobalSearchChange(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search fleet..."
            aria-label="Global search"
          />
        </div>

        <span className="date-pill">{getTodayISTLabel()}</span>

        <button
          type="button"
          className="icon-btn"
          aria-label="Notifications"
          title="Notifications"
          onClick={() => navigate('/notifications')}
        >
          <Bell size={15} />
        </button>

        <div className="dropdown-wrapper" ref={themeRef}>
          <button
            type="button"
            className="icon-btn"
            aria-label="Select theme"
            title="Switch theme"
            onClick={() => { setThemeOpen((v) => !v); setUserOpen(false); }}
          >
            <Palette size={15} />
          </button>
          {themeOpen && (
            <div className="dropdown-menu">
              {themes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`dropdown-item ${theme === t.id ? 'active' : ''}`}
                  onClick={() => { setTheme(t.id); setThemeOpen(false); }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: t.swatch, border: '1px solid var(--border-subtle)' }} />
                    {t.name}
                  </span>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t.mode}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="dropdown-wrapper" ref={userRef}>
          <button
            type="button"
            className="user-btn"
            onClick={() => { setUserOpen((v) => !v); setThemeOpen(false); }}
          >
            <div className="user-avatar">{initials}</div>
            <span>{user?.username || 'Account'}</span>
          </button>
          {userOpen && (
            <div className="dropdown-menu">
              <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{user?.username}</div>
                <div style={{ marginTop: 4 }}>
                  <StatusBadge status={user?.role || 'USER'} />
                </div>
              </div>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => { setUserOpen(false); navigate('/settings'); }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Settings size={14} /> Settings
                </span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                style={{ color: 'var(--danger)' }}
                onClick={() => { setUserOpen(false); logout(); navigate('/login'); }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <LogOut size={14} /> Sign Out
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
