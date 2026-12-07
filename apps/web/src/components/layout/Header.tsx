import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { NavView } from './Sidebar';
import { IconSearch } from '../icons/Icons';
import { NotificationCenter } from '../notifications/NotificationCenter';

interface HeaderProps {
  currentView: NavView;
  onOpenSearch?: () => void;
  onNavigate?: (view: NavView) => void;
}

export const Header: React.FC<HeaderProps> = ({ currentView, onOpenSearch, onNavigate }) => {
  const { authData, switchOrg } = useAuth();
  const [orgDropdownOpen, setOrgDropdownOpen] = React.useState(false);
  const [switching, setSwitching] = React.useState(false);

  const handleOrgSwitch = async (orgId: string) => {
    if (!authData || orgId === authData.organization.id) {
      setOrgDropdownOpen(false);
      return;
    }
    setSwitching(true);
    await switchOrg(orgId);
    setSwitching(false);
    setOrgDropdownOpen(false);
  };

  return (
    <header
      data-current-view={currentView}
      style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '0.65rem 1.75rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 20,
        height: '56px',
        boxSizing: 'border-box',
      }}
    >
      {/* Left: Search input matching mockup */}
      <div style={{ display: 'flex', alignItems: 'center', flex: 1, maxWidth: '420px' }}>
        <div
          onClick={onOpenSearch}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            width: '100%',
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '0.42rem 0.85rem',
            color: '#94a3b8',
            fontSize: '0.8125rem',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#cbd5e1';
            e.currentTarget.style.backgroundColor = '#f8fafc';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = '#e2e8f0';
            e.currentTarget.style.backgroundColor = '#ffffff';
          }}
        >
          <IconSearch size={15} color="#94a3b8" />
          <span style={{ color: '#94a3b8', fontWeight: 400, flex: 1 }}>
            Search leads, companies, deals, tickets...
          </span>
          <kbd
            style={{
              backgroundColor: '#f1f5f9',
              border: '1px solid #e2e8f0',
              borderRadius: '4px',
              padding: '0.1rem 0.35rem',
              fontSize: '0.6875rem',
              fontWeight: 600,
              color: '#94a3b8',
            }}
          >
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right: Organization selector, Notification bell, User avatar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', position: 'relative' }}>
        {/* Organization Switcher Dropdown */}
        {authData && (
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setOrgDropdownOpen(!orgDropdownOpen)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '0.38rem 0.75rem',
                color: '#0f172a',
                fontSize: '0.8125rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#cbd5e1')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#e2e8f0')}
            >
              <span style={{ display: 'flex', alignItems: 'center', color: '#2563eb' }}>🏢</span>
              <span>{authData.organization.name}</span>
              <span style={{ fontSize: '0.65rem', color: '#64748b' }}>▼</span>
            </button>

            {orgDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  right: 0,
                  width: '200px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                  zIndex: 50,
                  padding: '0.35rem',
                }}
              >
                <div
                  style={{
                    padding: '0.35rem 0.5rem',
                    fontSize: '0.6875rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    color: '#64748b',
                    letterSpacing: '0.04em',
                  }}
                >
                  Switch Organization
                </div>
                {authData.memberships.map((m) => (
                  <button
                    key={m.organizationId}
                    disabled={switching}
                    onClick={() => handleOrgSwitch(m.organizationId)}
                    style={{
                      width: '100%',
                      padding: '0.45rem 0.65rem',
                      borderRadius: '6px',
                      backgroundColor:
                        m.organizationId === authData.organization.id ? '#eff6ff' : 'transparent',
                      color:
                        m.organizationId === authData.organization.id ? '#2563eb' : '#0f172a',
                      border: 'none',
                      textAlign: 'left',
                      fontSize: '0.8125rem',
                      fontWeight: m.organizationId === authData.organization.id ? 600 : 400,
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                    onMouseEnter={(e) => {
                      if (m.organizationId !== authData.organization.id) {
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (m.organizationId !== authData.organization.id) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    <span>{m.organizationName}</span>
                    {m.organizationId === authData.organization.id && (
                      <span style={{ fontSize: '0.75rem', color: '#2563eb' }}>✓</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Notifications Popover */}
        <NotificationCenter onNavigate={onNavigate} />

        {/* User Avatar Circle matching AS in mockup */}
        {authData && (
          <div
            onClick={() => onNavigate && onNavigate('settings')}
            title={`${authData.user.firstName} ${authData.user.lastName} (${authData.role.name})`}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: '#3b82f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.75rem',
              cursor: 'pointer',
              border: '2px solid #ffffff',
              boxShadow: '0 0 0 1px #e2e8f0',
              flexShrink: 0,
            }}
          >
            {authData.user.firstName ? authData.user.firstName[0] : 'A'}
            {authData.user.lastName ? authData.user.lastName[0] : 'S'}
          </div>
        )}
      </div>
    </header>
  );
};
