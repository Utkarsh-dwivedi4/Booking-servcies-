import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation, ShieldCheck, Truck, CalendarClock, Wrench } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';
import { getErrorMessage } from '../../utils/formatters';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const { theme, setTheme, themes } = useTheme();

  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Username and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ username: username.trim(), password });
        showToast('Signed in to DriveEase', 'success');
      } else {
        await register({ username: username.trim(), password });
        showToast('Account created and signed in', 'success');
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Authentication failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="auth-hero-content">
          <div className="brand-mark" style={{ fontSize: '1.15rem' }}>
            <div className="brand-icon">
              <Navigation size={18} />
            </div>
            <span>DriveEase</span>
          </div>
          <h1>Fleet Operations & Rental Management</h1>
          <p className="page-subtitle" style={{ marginTop: 16, maxWidth: 440, fontSize: '0.95rem', lineHeight: 1.6 }}>
            Enterprise platform for commercial fleet dispatch, vehicle availability control,
            maintenance tracking, and customer booking lifecycle.
          </p>

          <div className="auth-hero-features">
            <div className="auth-hero-feature">
              <Truck size={18} />
              <span>Real-time fleet status & availability tracking</span>
            </div>
            <div className="auth-hero-feature">
              <CalendarClock size={18} />
              <span>End-to-end booking lifecycle management</span>
            </div>
            <div className="auth-hero-feature">
              <Wrench size={18} />
              <span>Maintenance scheduling with vehicle sync</span>
            </div>
            <div className="auth-hero-feature">
              <ShieldCheck size={18} />
              <span>JWT-secured API Gateway with role-based access</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {themes.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`btn btn-sm ${theme === t.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTheme(t.id)}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: t.swatch }} />
              {t.name}
            </button>
          ))}
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card">
          <div>
            <h2>{mode === 'login' ? 'Sign in' : 'Create Account'}</h2>
            <p className="page-subtitle" style={{ marginTop: 6 }}>
              {mode === 'login'
                ? 'Enter your operator credentials to continue.'
                : 'Register a new operator account.'}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => { setMode('login'); setError(''); }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => { setMode('register'); setError(''); }}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-field">
              <label htmlFor="auth-username">Username</label>
              <input
                id="auth-username"
                className="input"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
              />
            </div>

            <div className="form-field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                className="input"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>

            {error && <div className="field-error">{error}</div>}

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: 4, padding: '10px 16px' }}>
              {submitting ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
