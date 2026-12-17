import { useState } from 'react';
import { Eye, EyeOff, LoaderCircle, Shield } from 'lucide-react';
import { request } from '../api.js';
import { PostMortemLogo } from './BrandMark.jsx';

export default function LoginPage({ onLogin, notice = '' }) {
  const [email, setEmail] = useState('engineer@postmortem.local');
  const [password, setPassword] = useState('Engineer123!');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const fillDemo = (nextEmail, nextPassword) => {
    setEmail(nextEmail);
    setPassword(nextPassword);
    setError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      onLogin(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="pm-auth-page">
      <div className="pm-auth-card">
        <div className="pm-auth-brand">
          <PostMortemLogo size={26} color="var(--blue)" />
          <span>PostMortem Hub</span>
        </div>

        <h1>Sign in to your workspace</h1>
        <p className="pm-auth-sub">
          Track production incidents, coordinate timelines, and review attributed public
          postmortems.
        </p>

        {notice && (
          <div className="pm-alert" role="status" style={{ marginBottom: 12 }}>
            <span>{notice}</span>
          </div>
        )}

        <form className="pm-auth-form" onSubmit={submit}>
          <label className="pm-field">
            Email address
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="engineer@postmortem.local"
              autoComplete="username"
              required
            />
          </label>

          <div className="pm-field">
            <label htmlFor="login-password">Password</label>
            <div style={{ position: 'relative', marginTop: 6 }}>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                style={{ marginTop: 0, paddingRight: 40 }}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                aria-controls="login-password"
                onClick={() => setShowPassword((visible) => !visible)}
                style={{
                  position: 'absolute',
                  top: '50%',
                  right: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 6,
                  border: 0,
                  background: 'transparent',
                  color: 'var(--ink-muted)',
                  cursor: 'pointer',
                  transform: 'translateY(-50%)',
                }}
              >
                {showPassword ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="pm-alert pm-alert-error" role="alert" style={{ marginBottom: 4 }}>
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="pm-auth-submit" disabled={busy}>
            {busy && <LoaderCircle className="spin" size={16} />}
            Sign in
          </button>
        </form>

        <div className="pm-auth-helper">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <Shield size={14} color="var(--blue)" />
            <strong style={{ marginBottom: 0 }}>Demo workspace accounts</strong>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <button
              type="button"
              className="pm-btn pm-btn-outline pm-btn-sm"
              onClick={() => fillDemo('engineer@postmortem.local', 'Engineer123!')}
            >
              Use Engineer
            </button>
            <button
              type="button"
              className="pm-btn pm-btn-outline pm-btn-sm"
              onClick={() => fillDemo('admin@postmortem.local', 'Admin123!')}
            >
              Use Admin
            </button>
          </div>
          <div>
            Engineer: <code>engineer@postmortem.local</code> / <code>Engineer123!</code>
          </div>
          <div>
            Admin: <code>admin@postmortem.local</code> / <code>Admin123!</code>
          </div>
        </div>
      </div>
    </main>
  );
}
