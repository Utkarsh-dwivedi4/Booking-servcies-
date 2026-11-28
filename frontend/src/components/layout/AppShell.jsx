import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

export default function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  return (
    <div className="app-shell">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="app-main">
        <Topbar
          onOpenMobile={() => setMobileOpen(true)}
          globalSearch={globalSearch}
          onGlobalSearchChange={setGlobalSearch}
        />
        <main className="page-content">
          <Outlet context={{ globalSearch }} />
        </main>
      </div>
    </div>
  );
}
