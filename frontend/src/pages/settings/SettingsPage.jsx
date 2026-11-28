import { useEffect, useState } from 'react';
import { RefreshCw, Radio } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { API_BASE_URL } from '../../api/axiosInstance';
import { authApi } from '../../api/authApi';
import { vehicleApi } from '../../api/vehicleApi';
import { bookingApi } from '../../api/bookingApi';
import { maintenanceApi } from '../../api/maintenanceApi';
import { customerApi } from '../../api/customerApi';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';

export default function SettingsPage() {
  const { theme, setTheme, themes } = useTheme();
  const { user } = useAuth();
  const [checks, setChecks] = useState([]);
  const [checking, setChecking] = useState(false);

  const runHealthChecks = async () => {
    setChecking(true);
    const probes = [
      { name: 'API Gateway / Auth Service', fn: () => authApi.me() },
      { name: 'Vehicle Service', fn: () => vehicleApi.getAll() },
      { name: 'Maintenance API', fn: () => maintenanceApi.getAll() },
      { name: 'Booking Service', fn: () => bookingApi.getAll() },
      { name: 'Customer API', fn: () => customerApi.getAll() },
    ];

    const results = await Promise.all(
      probes.map(async (p) => {
        const started = performance.now();
        try {
          await p.fn();
          return { name: p.name, status: 'AVAILABLE', latency: `${Math.round(performance.now() - started)} ms` };
        } catch {
          return { name: p.name, status: 'MAINTENANCE', latency: 'Unreachable' };
        }
      })
    );
    setChecks(results);
    setChecking(false);
  };

  useEffect(() => { runHealthChecks(); }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <PageHeader
        title="Platform Settings"
        subtitle="Appearance, session details, and microservice diagnostics."
      />

      {/* Theme Selector */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Appearance</h3>
          <p className="page-subtitle">Theme persists locally in your browser.</p>
        </div>
        <div className="stats-grid">
          {themes.map((t) => (
            <button
              key={t.id}
              type="button"
              className="card"
              onClick={() => setTheme(t.id)}
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                borderColor: theme === t.id ? 'var(--accent)' : 'var(--border-subtle)',
                background: theme === t.id ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                borderWidth: theme === t.id ? 2 : 1,
                transition: 'all 0.15s ease',
              }}
            >
              <div className="toolbar">
                <strong style={{ fontSize: '0.88rem' }}>{t.name}</strong>
                <span style={{ width: 14, height: 14, borderRadius: '50%', background: t.swatch, border: '2px solid var(--border-subtle)' }} />
              </div>
              <p className="page-subtitle" style={{ marginTop: 6, fontSize: '0.78rem' }}>{t.mode} Mode</p>
            </button>
          ))}
        </div>
      </div>

      {/* Session Info */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Operator Session</h3>
        <div className="form-grid" style={{ fontSize: '0.88rem' }}>
          <div><strong>Username:</strong> {user?.username || '—'}</div>
          <div><strong>Role:</strong> <StatusBadge status={user?.role || 'USER'} /></div>
          <div><strong>Gateway:</strong> <code style={{ fontSize: '0.82rem', background: 'var(--bg-subtle)', padding: '2px 6px', borderRadius: 4 }}>{API_BASE_URL}</code></div>
        </div>
      </div>

      {/* Service Health */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="toolbar">
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Backend Services</h3>
            <p className="page-subtitle">Real-time endpoint checks through API Gateway.</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={runHealthChecks} disabled={checking}>
            <RefreshCw size={14} /> {checking ? 'Checking...' : 'Re-check'}
          </button>
        </div>

        <div style={{ display: 'grid', gap: 8 }}>
          {checks.map((c) => (
            <div
              key={c.name}
              className="toolbar"
              style={{
                padding: '10px 14px',
                background: 'var(--bg-elevated)',
                borderRadius: 6,
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontWeight: 500, fontSize: '0.86rem' }}>{c.name}</span>
              <div className="toolbar-group">
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{c.latency}</span>
                <StatusBadge status={c.status === 'AVAILABLE' ? 'AVAILABLE' : 'CANCELLED'} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* GPS Module */}
      <div className="card toolbar">
        <div className="toolbar-group">
          <Radio size={18} style={{ color: 'var(--text-muted)' }} />
          <div>
            <strong>GPS Telematics</strong>
            <p className="page-subtitle">No telematics device feed connected.</p>
          </div>
        </div>
        <StatusBadge status="CANCELLED" />
      </div>
    </div>
  );
}
