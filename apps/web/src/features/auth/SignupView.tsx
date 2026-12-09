import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { bluemoonAssets } from '../../assets/bluemoonAssets';
import { IconCheck, IconBuilding, IconLock, IconAlertCircle } from '../../components/icons/Icons';
import { NavView } from '../../components/layout/Sidebar';

interface SignupViewProps {
  onNavigate: (view: NavView) => void;
}

export const SignupView: React.FC<SignupViewProps> = ({ onNavigate }) => {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [role, setRole] = useState('viewer');
  const [agree, setAgree] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agree) return;
    setError(null);
    setLoading(true);

    const res = await signUp({
      fullName,
      email,
      password,
      organizationName: orgName,
      role,
    });
    setLoading(false);

    if (res.success) {
      setSuccessMsg('Workspace created successfully!');
      setTimeout(() => {
        onNavigate('dashboard');
      }, 1200);
    } else {
      setError(res.error || 'Failed to create workspace. Please check your details.');
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#f8fafc',
        fontFamily: 'var(--bm-font-sans)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflowX: 'hidden',
      }}
    >
      {/* Top Bar with Sign In Link */}
      <header
        style={{
          padding: '1.25rem 2.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 10,
        }}
      >
        <div
          onClick={() => onNavigate('landing')}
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
              boxShadow: '0 2px 8px rgba(37, 99, 235, 0.35)',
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
          <div
            style={{
              fontWeight: 700,
              fontSize: '1.1rem',
              letterSpacing: '-0.02em',
              color: '#0f172a',
            }}
          >
            BlueMoon Groups
          </div>
        </div>

        <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
          Already have an account?{' '}
          <button
            onClick={() => onNavigate('login')}
            style={{
              background: 'none',
              border: 'none',
              color: '#2563eb',
              fontWeight: 600,
              cursor: 'pointer',
              padding: 0,
              fontSize: '0.84rem',
            }}
          >
            Sign in
          </button>
        </div>
      </header>

      {/* Main 3-Zone Workspace Registration */}
      <main
        style={{
          flex: 1,
          maxWidth: '1280px',
          width: '100%',
          margin: '0 auto',
          padding: '1rem 2.5rem 3rem',
          display: 'grid',
          gridTemplateColumns: '30% 36% 34%',
          gap: '2.5rem',
          alignItems: 'center',
          boxSizing: 'border-box',
        }}
      >
        {/* Left Zone: Brand & Benefits */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#64748b',
                marginBottom: '0.75rem',
              }}
            >
              A BRIGHTER WAY TO BUILD
            </div>

            <h1
              style={{
                fontSize: 'clamp(2.4rem, 3.5vw, 3.25rem)',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                lineHeight: 1.1,
                color: '#0f172a',
                margin: '0 0 1rem 0',
              }}
            >
              Create your
              <br />
              <span style={{ color: '#2563eb' }}>workspace</span>
            </h1>

            <p
              style={{
                fontSize: '0.9375rem',
                color: '#475569',
                lineHeight: 1.55,
                margin: '0 0 2rem 0',
              }}
            >
              Join thousands of teams growing with BlueMoon Groups.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[
                'No credit card required',
                'Free plan to get started',
                'Secure and compliant',
                'Scale as you grow',
              ].map((benefit) => (
                <div
                  key={benefit}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}
                >
                  <div
                    style={{
                      width: '22px',
                      height: '22px',
                      borderRadius: '50%',
                      backgroundColor: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#2563eb',
                      flexShrink: 0,
                    }}
                  >
                    <IconCheck size={12} color="#2563eb" />
                  </div>
                  <span style={{ fontSize: '0.875rem', fontWeight: 500, color: '#334155' }}>
                    {benefit}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              marginTop: '3.5rem',
              fontSize: '0.75rem',
              color: '#94a3b8',
              letterSpacing: '0.02em',
            }}
          >
            People. Customers. A brighter tomorrow.
          </div>
        </div>

        {/* Center Zone: Snowy Mountain Imagery Window */}
        <div
          style={{
            position: 'relative',
            height: '520px',
            borderRadius: '20px',
            overflow: 'hidden',
            boxShadow: '0 15px 35px -5px rgba(0, 0, 0, 0.1)',
            border: '1px solid #e2e8f0',
          }}
        >
          <img
            src={bluemoonAssets.mountains}
            alt="Majestic Mountain"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 40%',
            }}
          />

          {/* Soft top gradient and quote */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0.1) 40%, rgba(15, 23, 42, 0.4) 100%)',
              padding: '2rem 1.75rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: 'Georgia, "Playfair Display", serif',
                  fontStyle: 'italic',
                  fontSize: '1.05rem',
                  lineHeight: 1.5,
                  color: '#0f172a',
                  maxWidth: '240px',
                }}
              >
                &ldquo;Great teams build extraordinary customer experiences.&rdquo;
              </div>
              <div
                style={{
                  width: '28px',
                  height: '2px',
                  backgroundColor: '#2563eb',
                  marginTop: '0.75rem',
                }}
              />
            </div>
          </div>
        </div>

        {/* Right Zone: Compact White Signup Card */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '1.85rem',
            boxShadow: '0 10px 30px -5px rgba(0, 0, 0, 0.05)',
            width: '100%',
            maxWidth: '380px',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ marginBottom: '1.25rem' }}>
            <h2
              style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: '#0f172a',
                margin: '0 0 0.25rem 0',
                letterSpacing: '-0.02em',
              }}
            >
              Create your workspace
            </h2>
            <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: 0 }}>
              Start your BlueMoon Groups journey today.
            </p>
          </div>

          {successMsg ? (
            <div
              style={{
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '10px',
                padding: '1.25rem',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 0.75rem',
                }}
              >
                <IconCheck size={18} color="#ffffff" />
              </div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  color: '#0f172a',
                  marginBottom: '0.35rem',
                }}
              >
                Workspace Ready!
              </div>
              <p
                style={{
                  fontSize: '0.78rem',
                  color: '#475569',
                  lineHeight: 1.5,
                  margin: '0 0 1rem',
                }}
              >
                Your enterprise workspace has been created. Redirecting to your dashboard...
              </p>
              <button
                onClick={() => onNavigate('dashboard')}
                style={{
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '0.55rem 1.25rem',
                  fontWeight: 600,
                  fontSize: '0.8125rem',
                  cursor: 'pointer',
                  width: '100%',
                }}
              >
                Open Dashboard →
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
            >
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
                  }}
                >
                  <IconAlertCircle size={15} color="#b91c1c" />
                  <span>{error}</span>
                </div>
              )}
              {/* Full Name */}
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
                  Full name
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
                    👤
                  </span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarush Singh"
                    style={{
                      width: '100%',
                      padding: '0.5rem 0.75rem 0.5rem 2.2rem',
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
                    placeholder="Create a strong password"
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

              {/* Organization Name */}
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
                  Organization name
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
                    <IconBuilding size={13} color="#94a3b8" />
                  </span>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Your company name"
                    style={{
                      width: '100%',
                      padding: '0.5rem 0.75rem 0.5rem 2.2rem',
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

              {/* Role Selection */}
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
                  Role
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
                    👤
                  </span>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.5rem 0.75rem 0.5rem 2.2rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.8125rem',
                      backgroundColor: '#ffffff',
                      boxSizing: 'border-box',
                      outline: 'none',
                      color: '#0f172a',
                    }}
                  >
                    <option value="viewer">Viewer</option>
                    <option value="analyst">Analyst</option>
                    <option value="manager">Manager</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                </div>
                <p style={{ fontSize: '0.68rem', color: '#94a3b8', marginTop: '0.2rem' }}>
                  Role determines your permissions in the lab
                </p>
              </div>

              {/* Terms Checkbox */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginTop: '0.2rem',
                }}
              >
                <input
                  type="checkbox"
                  id="agree"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  style={{ borderRadius: '4px', cursor: 'pointer', accentColor: '#2563eb' }}
                />
                <label
                  htmlFor="agree"
                  style={{ fontSize: '0.73rem', color: '#64748b', cursor: 'pointer' }}
                >
                  I agree to the{' '}
                  <span style={{ color: '#2563eb', textDecoration: 'underline' }}>
                    Terms of Service
                  </span>{' '}
                  and{' '}
                  <span style={{ color: '#2563eb', textDecoration: 'underline' }}>
                    Privacy Policy
                  </span>
                </label>
              </div>

              {/* Primary Button */}
              <button
                type="submit"
                disabled={!agree || loading}
                style={{
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '0.65rem 1rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: agree && !loading ? 'pointer' : 'not-allowed',
                  opacity: agree && !loading ? 1 : 0.6,
                  marginTop: '0.4rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.15)',
                  transition: 'all 150ms ease',
                }}
                onMouseEnter={(e) => {
                  if (agree && !loading) e.currentTarget.style.backgroundColor = '#1e293b';
                }}
                onMouseLeave={(e) => {
                  if (agree && !loading) e.currentTarget.style.backgroundColor = '#0f172a';
                }}
              >
                <span>{loading ? 'Creating workspace...' : 'Create workspace'}</span>
                <span>→</span>
              </button>

              {/* OR Divider */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  margin: '0.25rem 0',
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
                  setFullName('Aarush Singh');
                  setEmail('aarush@bluemoon.io');
                  setPassword('Password123!@#');
                  setOrgName('BlueMoon Labs');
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
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
