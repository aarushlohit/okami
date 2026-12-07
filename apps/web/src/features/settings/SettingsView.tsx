import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api';
import { NavView } from '../../components/layout/Sidebar';
import {
  IconUser,
  IconShield,
  IconBuilding,
  IconLock,
  IconCheckCircle,
  IconAlertCircle,
} from '../../components/icons/Icons';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

interface SettingsViewProps {
  onNavigate?: (view: NavView) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onNavigate }) => {
  const { authData, switchOrg } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'organization' | 'security' | 'system'>(
    'profile',
  );

  // Change password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);

  // Switch org state
  const [switching, setSwitching] = useState(false);
  const [orgSwitchSuccess, setOrgSwitchSuccess] = useState<string | null>(null);

  if (!authData) return null;

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(null);

    if (newPassword !== confirmPassword) {
      setPassError('New password and confirmation do not match');
      return;
    }

    if (newPassword.length < 8) {
      setPassError('New password must be at least 8 characters long');
      return;
    }

    setChangingPass(true);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
      });

      if (res.success) {
        setPassSuccess('Password successfully updated! Your active session remains authenticated.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPassError(res.error?.message || 'Failed to update password');
      }
    } catch (err: unknown) {
      setPassError(err instanceof Error ? err.message : 'Error changing password');
    } finally {
      setChangingPass(false);
    }
  };

  const handleOrgSwitch = async (orgId: string) => {
    if (orgId === authData.organization.id) return;
    setSwitching(true);
    setOrgSwitchSuccess(null);
    try {
      const res = await switchOrg(orgId);
      if (res.success) {
        setOrgSwitchSuccess('Switched organization context successfully!');
      }
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h2
          style={{
            margin: 0,
            fontSize: '1.5rem',
            fontWeight: 800,
            color: '#0f172a',
            letterSpacing: '-0.02em',
          }}
        >
          Workspace & Security Settings
        </h2>
        <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#64748b' }}>
          Manage your operator identity, active tenant context, and role-based access control
          policies.
        </p>
      </div>

      {/* Settings Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          borderBottom: '1px solid #e2e8f0',
          marginBottom: '2rem',
          overflowX: 'auto',
        }}
      >
        {[
          { id: 'profile', label: 'Operator Profile', icon: <IconUser size={16} /> },
          { id: 'organization', label: 'Organization & Tenancy', icon: <IconBuilding size={16} /> },
          { id: 'security', label: 'Security & Permissions', icon: <IconShield size={16} /> },
          { id: 'system', label: 'Lab & System Health', icon: <IconLock size={16} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            style={{
              padding: '0.75rem 1.25rem',
              border: 'none',
              borderBottom: activeTab === tab.id ? '2px solid #2563eb' : '2px solid transparent',
              backgroundColor: 'transparent',
              color: activeTab === tab.id ? '#2563eb' : '#64748b',
              fontWeight: activeTab === tab.id ? 700 : 500,
              fontSize: '0.875rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.15s ease',
            }}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'profile' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Identity Card */}
          <Card>
            <CardHeader>
              <CardTitle>Operator Identity</CardTitle>
              <CardDescription>
                Your registered user information and authentication tokens.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1.5rem',
                  marginBottom: '1.5rem',
                }}
              >
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '1.5rem',
                    boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.2)',
                  }}
                >
                  {authData.user.firstName[0]}
                  {authData.user.lastName[0]}
                </div>
                <div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>
                    {authData.user.firstName} {authData.user.lastName}
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#64748b', marginTop: '0.125rem' }}>
                    {authData.user.email}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <span
                      style={{
                        backgroundColor: '#dbeafe',
                        color: '#1d4ed8',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                      }}
                    >
                      {authData.role.name}
                    </span>
                    {authData.user.isSuperAdmin && (
                      <span
                        style={{
                          backgroundColor: '#fef3c7',
                          color: '#b45309',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '9999px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                        }}
                      >
                        Super Admin
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '1rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid #f1f5f9',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                    USER ID
                  </div>
                  <code style={{ fontSize: '0.8125rem', color: '#334155' }}>
                    {authData.user.id}
                  </code>
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                    TENANT CONTEXT
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#334155', fontWeight: 600 }}>
                    {authData.organization.name}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Change Password Card */}
          <Card>
            <CardHeader>
              <CardTitle>Change Security Password</CardTitle>
              <CardDescription>
                Updates your bcrypt-hashed credential in the authenticated tenant repository.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {passSuccess && (
                <div
                  style={{
                    padding: '0.875rem 1rem',
                    borderRadius: '8px',
                    marginBottom: '1.25rem',
                    backgroundColor: '#ecfdf5',
                    color: '#065f46',
                    border: '1px solid #a7f3d0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.875rem',
                  }}
                >
                  <IconCheckCircle size={18} color="#059669" />
                  <span>{passSuccess}</span>
                </div>
              )}

              {passError && (
                <div
                  style={{
                    padding: '0.875rem 1rem',
                    borderRadius: '8px',
                    marginBottom: '1.25rem',
                    backgroundColor: '#fef2f2',
                    color: '#991b1b',
                    border: '1px solid #fecaca',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.875rem',
                  }}
                >
                  <IconAlertCircle size={18} color="#dc2626" />
                  <span>{passError}</span>
                </div>
              )}

              <form onSubmit={handlePasswordChange} style={{ maxWidth: '440px' }}>
                <div style={{ marginBottom: '1rem' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      color: '#334155',
                      marginBottom: '0.375rem',
                    }}
                  >
                    Current Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.625rem 0.875rem',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      color: '#334155',
                      marginBottom: '0.375rem',
                    }}
                  >
                    New Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 characters"
                    style={{
                      width: '100%',
                      padding: '0.625rem 0.875rem',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      color: '#334155',
                      marginBottom: '0.375rem',
                    }}
                  >
                    Confirm New Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.625rem 0.875rem',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <Button variant="primary" type="submit" loading={changingPass}>
                  Update Password
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'organization' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <Card>
            <CardHeader>
              <CardTitle>Active Organization Context</CardTitle>
              <CardDescription>
                Multi-tenancy partition and boundary enforcement for records and storage.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {orgSwitchSuccess && (
                <div
                  style={{
                    padding: '0.875rem 1rem',
                    borderRadius: '8px',
                    marginBottom: '1.25rem',
                    backgroundColor: '#ecfdf5',
                    color: '#065f46',
                    border: '1px solid #a7f3d0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.875rem',
                  }}
                >
                  <IconCheckCircle size={18} color="#059669" />
                  <span>{orgSwitchSuccess}</span>
                </div>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1.25rem',
                  marginBottom: '1.5rem',
                }}
              >
                <div
                  style={{
                    padding: '1rem',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>NAME</div>
                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 700,
                      color: '#0f172a',
                      marginTop: '0.25rem',
                    }}
                  >
                    {authData.organization.name}
                  </div>
                </div>

                <div
                  style={{
                    padding: '1rem',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>SLUG</div>
                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 700,
                      color: '#2563eb',
                      marginTop: '0.25rem',
                    }}
                  >
                    {authData.organization.slug}
                  </div>
                </div>

                <div
                  style={{
                    padding: '1rem',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                    ORGANIZATION ID
                  </div>
                  <code
                    style={{
                      fontSize: '0.8125rem',
                      color: '#334155',
                      display: 'block',
                      marginTop: '0.25rem',
                    }}
                  >
                    {authData.organization.id}
                  </code>
                </div>
              </div>

              {/* Memberships Switcher */}
              <div
                style={{
                  marginTop: '1.5rem',
                  borderTop: '1px solid #f1f5f9',
                  paddingTop: '1.5rem',
                }}
              >
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: '0.9375rem',
                    color: '#0f172a',
                    marginBottom: '0.5rem',
                  }}
                >
                  Switch Organization Membership
                </div>
                <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: '0 0 1rem 0' }}>
                  Select another registered organization you belong to to re-bind your active tenant
                  session.
                </p>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    maxWidth: '500px',
                  }}
                >
                  {authData.memberships.map((m) => (
                    <div
                      key={m.organizationId}
                      style={{
                        padding: '0.875rem 1rem',
                        borderRadius: '8px',
                        border:
                          m.organizationId === authData.organization.id
                            ? '2px solid #2563eb'
                            : '1px solid #e2e8f0',
                        backgroundColor:
                          m.organizationId === authData.organization.id ? '#eff6ff' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0f172a' }}>
                          {m.organizationName}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          Slug: {m.organizationSlug}
                        </div>
                      </div>

                      {m.organizationId === authData.organization.id ? (
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563eb' }}>
                          ✓ Active Context
                        </span>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={switching}
                          onClick={() => handleOrgSwitch(m.organizationId)}
                        >
                          Switch
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'security' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <Card>
            <CardHeader>
              <CardTitle>Role-Based Access Control (RBAC)</CardTitle>
              <CardDescription>
                Permissions assigned to your active role in this organization tenant.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                  ASSIGNED ROLE
                </div>
                <div
                  style={{
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    color: '#0f172a',
                    marginTop: '0.25rem',
                  }}
                >
                  {authData.role.name}
                </div>
              </div>

              <div
                style={{
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: '0.75rem',
                }}
              >
                Granted Action Permissions ({authData.role.permissions.length}):
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {authData.role.permissions.map((p) => (
                  <span
                    key={p}
                    style={{
                      backgroundColor: p === '*' ? '#fef3c7' : '#f1f5f9',
                      color: p === '*' ? '#b45309' : '#334155',
                      border: p === '*' ? '1px solid #fde68a' : '1px solid #e2e8f0',
                      padding: '0.25rem 0.625rem',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontFamily: 'monospace',
                      fontWeight: 600,
                    }}
                  >
                    {p}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Session Security Guardrails</CardTitle>
              <CardDescription>
                Cryptographic tokens and zero-trust session management.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  fontSize: '0.8125rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>Cookie Protection</span>
                  <span style={{ fontWeight: 600, color: '#059669' }}>HttpOnly • SameSite=Lax</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>JWT Signature Scheme</span>
                  <span style={{ fontWeight: 600, color: '#334155' }}>
                    RS256 / HS256 with Rotation
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>Multi-Tenancy Enforcement</span>
                  <span style={{ fontWeight: 600, color: '#2563eb' }}>
                    Strict orgId Filtering in Mongoose/Prisma
                  </span>
                </div>
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}
                >
                  <span style={{ color: '#64748b' }}>Storage Isolation</span>
                  <span style={{ fontWeight: 600, color: '#334155' }}>MinIO Bucket per Tenant</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'system' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <Card>
            <CardHeader>
              <CardTitle>Security Laboratory & Architecture Navigation</CardTitle>
              <CardDescription>
                Authorized security testing portals and administrative consoles.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p
                style={{
                  fontSize: '0.875rem',
                  color: '#475569',
                  lineHeight: 1.6,
                  margin: '0 0 1.5rem 0',
                }}
              >
                BlueMoon Groups serves as a live cybersecurity laboratory. Students perform ethical,
                authorized penetration testing against injected scenarios following strict Rules of
                Engagement (RoE).
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '1rem',
                }}
              >
                {onNavigate && (
                  <>
                    <div
                      onClick={() => onNavigate('security-lab-scope')}
                      style={{
                        padding: '1.25rem',
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#2563eb';
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e2e8f0';
                        e.currentTarget.style.backgroundColor = '#ffffff';
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a' }}>
                        Authorized Testing Scope &rarr;
                      </div>
                      <div
                        style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '0.25rem' }}
                      >
                        View in-scope and out-of-scope targets, endpoints, and safe harbor
                        declarations.
                      </div>
                    </div>

                    <div
                      onClick={() => onNavigate('security-lab-roe')}
                      style={{
                        padding: '1.25rem',
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#2563eb';
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e2e8f0';
                        e.currentTarget.style.backgroundColor = '#ffffff';
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a' }}>
                        Rules of Engagement (RoE) &rarr;
                      </div>
                      <div
                        style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '0.25rem' }}
                      >
                        Review permitted vulnerability research activities and disclosure standards.
                      </div>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
