import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Truck,
  CircleCheckBig,
  CalendarClock,
  ArrowRightLeft,
  Wrench,
  Users,
  BarChart3,
  Bell,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Navigation,
} from 'lucide-react';

const NAV_GROUPS = [
  {
    label: 'Operations',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/vehicles', label: 'Fleet', icon: Truck },
      { to: '/availability', label: 'Availability', icon: CircleCheckBig },
      { to: '/bookings', label: 'Bookings', icon: CalendarClock },
      { to: '/operations', label: 'Rental Ops', icon: ArrowRightLeft },
    ],
  },
  {
    label: 'Management',
    items: [
      { to: '/maintenance', label: 'Maintenance', icon: Wrench },
      { to: '/customers', label: 'Customers', icon: Users },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  return (
    <>
      <div
        className={`sidebar-overlay ${mobileOpen ? 'visible' : ''}`}
        onClick={onCloseMobile}
      />
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <div className="brand-icon">
              <Navigation size={16} />
            </div>
            <span className="brand-text">DriveEase</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{ border: 'none', background: 'transparent' }}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="nav-section-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onCloseMobile}
                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon size={17} />
                    <span className="nav-label">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="nav-label">DriveEase Fleet Ops · v1.0</span>
        </div>
      </aside>
    </>
  );
}
