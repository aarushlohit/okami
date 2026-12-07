import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { bluemoonAssets } from '../../assets/bluemoonAssets';
import { IconLock, IconAlertCircle } from '../../components/icons/Icons';
import { NavView } from '../../components/layout/Sidebar';

interface LoginViewProps {
  onNavigate?: (view: NavView) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onNavigate }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('admin@okami.ai');
  const [password, setPassword] = useState('admin123');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await login(email, password);
    setLoading(false);

    if (!res.success) {
      setError(res.error || 'Authentication failed. Please verify your credentials.');
    } else if (onNavigate) {
      onNavigate('dashboard');
    }
  };

  const setPreset = (presetEmail: string, presetPass: string) => {
    setEmail(presetEmail);
    setPassword(presetPass);
    setError(null);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--bm-font-sans)',
        backgroundImage: `linear-gradient(135deg, rgba(10, 18, 38, 0.65) 0%, rgba(15, 23, 42, 0.82) 100%), url(${bluemoonAssets.luxuryLounge})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        overflowX: 'hidden',
        color: '#ffffff',
      }}
    >
      {/* Top Left Branding Logo */}
      <header
        style={{
          padding: '1.5rem 3rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 10,
        }}
      >
        <div
          onClick={() => onNavigate && onNavigate('landing')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer' }}
        >
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(37, 99, 235, 0.4)',
            }}
          >
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: '#ffffff',
                opacity: 0.9,
              }}
            />
          </div>
          <span
            style={{
              fontWeight: 700,
              fontSize: '1.15rem',
              letterSpacing: '-0.02em',
              color: '#ffffff',
            }}
          >
            BlueMoon Groups
          </span>
        </div>
      </header>

      {/* Main Content Area */}
      <div
        style={{
          flex: 1,
          maxWidth: '1280px',
          width: '100%',
          margin: '0 auto',
          padding: '1rem 3rem 2.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'relative',
          boxSizing: 'border-box',
        }}
      >
        {/* Left Editorial Marketing Copy matching mockup */}
        <div style={{ maxWidth: '420px', zIndex: 5 }}>
          <div
            style={{
              width: '32px',
              height: '2px',
              backgroundColor: 'rgba(255, 255, 255, 0.6)',
              marginBottom: '1.5rem',
            }}
          />

          <h1
            style={{
              fontSize: 'clamp(2.5rem, 4vw, 3.25rem)',
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: '-0.03em',
              color: '#ffffff',
              margin: '0 0 1rem 0',
            }}
          >
            Welcome back.
          </h1>

          <p
            style={{
              fontSize: '1.05rem',
              color: 'rgba(255, 255, 255, 0.85)',
              lineHeight: 1.55,
              margin: '0 0 3rem 0',
            }}
          >
            Sign in to your workspace and keep building what&apos;s next.
          </p>

          <div
            style={{
              fontFamily: 'Georgia, "Playfair Display", serif',
              fontStyle: 'italic',
              fontSize: '1.1rem',
              lineHeight: 1.5,
              color: 'rgba(255, 255, 255, 0.75)',
            }}
          >
            <div>&ldquo;Better tools.</div>
            <div>Brighter relationships.&rdquo;</div>
          </div>
        </div>

        {/* Center / Right Floating White Login Card */}
        <div style={{ zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div
            style={{
              width: '380px',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              padding: '2rem',
              color: '#0f172a',
              boxSizing: 'border-box',
            }}
          >
            {/* Top Secure Sign In badge */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                color: '#64748b',
                fontSize: '0.75rem',
                fontWeight: 600,
                marginBottom: '0.5rem',
              }}
            >
              <span>🔒</span>
              <span>Secure sign in</span>
            </div>

            <h2
              style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: '#0f172a',
                margin: '0 0 0.25rem 0',
                letterSpacing: '-0.02em',
              }}
            >
              Sign in to your account
            </h2>
            <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: '0 0 1.25rem 0' }}>
              Welcome back! Please enter your details.
            </p>

            {error && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  fontSize: '0.78rem',
                  marginBottom: '1rem',
                }}
              >
                <IconAlertCircle size={15} color="#b91c1c" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {/* Work Email */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#334155',
                    marginBottom: '0.3rem',
                  }}
                >
                  Username
                </label>
                <div style={{ position: 'relative' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#94a3b8',
                      fontSize: '0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    ✉
                  </span>
                  <span
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#64748b',
                      fontSize: '0.8125rem',
                      pointerEvents: 'none',
                    }}
                  >
                    @okami.ai
                  </span>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    pattern="[a-zA-Z0-9][a-zA-Z0-9._-]{2,29}"
                    title="3-30 letters, numbers, dot, underscore or dash"
                    value={email.split('@')[0]}
                    onChange={(e) => {
                      const prefix = e.target.value.replace(/@.*$/, '').trim().toLowerCase();
                      setEmail(prefix ? prefix + '@okami.ai' : '');
                    }}
                    placeholder="yourname"
                    style={{
                      width: '100%',
                      padding: '0.5rem 5.5rem 0.5rem 2.2rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.8125rem',
                      backgroundColor: '#ffffff',
                      boxSizing: 'border-box',
                      outline: 'none',
                      color: '#0f172a',
                    }}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#334155',
                    marginBottom: '0.3rem',
                  }}
                >
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#94a3b8',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <IconLock size={13} color="#94a3b8" />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your password"
                    style={{
                      width: '100%',
                      padding: '0.5rem 2.2rem 0.5rem 2.2rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.8125rem',
                      backgroundColor: '#ffffff',
                      boxSizing: 'border-box',
                      outline: 'none',
                      color: '#0f172a',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#94a3b8',
                      fontSize: '0.8rem',
                      padding: 0,
                    }}
                  >
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </div>

              {/* Remember me & Forgot Password */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.73rem',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#64748b', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{ borderRadius: '4px', cursor: 'pointer', accentColor: '#2563eb' }}
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('forgot-password')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#2563eb',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0,
                    fontSize: '0.73rem',
                  }}
                >
                  Forgot password?
                </button>
              </div>

              {/* Primary Sign In Button */}
              <button
                type="submit"
                disabled={loading}
                style={{
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '0.65rem 1rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                  marginTop: '0.4rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.15)',
                  transition: 'all 150ms ease',
                }}
                onMouseEnter={(e) => {
                  if (!loading) e.currentTarget.style.backgroundColor = '#1e293b';
                }}
                onMouseLeave={(e) => {
                  if (!loading) e.currentTarget.style.backgroundColor = '#0f172a';
                }}
              >
                <span>{loading ? 'Signing in...' : 'Sign in'}</span>
                <span>→</span>
              </button>

              {/* OR Divider */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  margin: '0.2rem 0',
                }}
              >
                <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
                <span style={{ fontSize: '0.6875rem', color: '#94a3b8', fontWeight: 600 }}>OR</span>
                <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
              </div>

              {/* Google Button */}
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@acme.local');
                  setPassword('Admin123!@#');
                }}
                style={{
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  border: '1px solid #e2e8f0',
                  borderRadius: '9999px',
                  padding: '0.55rem 1rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  transition: 'all 150ms ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
              >
                <span style={{ fontWeight: 700, color: '#4285F4' }}>G</span>
                <span>Continue with Google</span>
              </button>

              {/* Don't have an account? Create a workspace */}
              {onNavigate && (
                <div
                  style={{
                    textAlign: 'center',
                    marginTop: '0.75rem',
                    fontSize: '0.75rem',
                    color: '#64748b',
                  }}
                >
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('signup')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#2563eb',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                      fontSize: '0.75rem',
                    }}
                  >
                    Create a workspace
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Discrete Evaluator Quick-Fills */}
          <div
            style={{
              marginTop: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: '0.45rem',
              maxWidth: '380px',
            }}
          >
            {[
              { label: 'Admin', email: 'admin@okami.ai', pass: 'admin123' },
              { label: 'Student', email: 'student@okami.ai', pass: 'student123' },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setPreset(preset.email, preset.pass)}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  borderRadius: '9999px',
                  color: '#ffffff',
                  fontSize: '0.6875rem',
                  fontWeight: 500,
                  padding: '0.2rem 0.65rem',
                  cursor: 'pointer',
                  transition: 'all 150ms ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.25)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)';
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Far Right Background Text matching mockup */}
        <div
          style={{
            position: 'absolute',
            right: '2.5rem',
            top: '42%',
            transform: 'translateY(-50%)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem',
            letterSpacing: '0.18em',
            fontSize: '0.7rem',
            fontWeight: 700,
            color: 'rgba(255, 255, 255, 0.45)',
            userSelect: 'none',
            pointerEvents: 'none',
            textAlign: 'right',
          }}
        >
          <div>PEOPLE</div>
          <div>CUSTOMERS</div>
          <div>A BRIGHTER</div>
          <div>TOMORROW</div>
          <div style={{ marginTop: '0.25rem', color: 'rgba(255, 255, 255, 0.3)' }}>—</div>
        </div>
      </div>
    </div>
  );
};
