import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  IconDashboard,
  IconLeads,
  IconCompanies,
  IconContacts,
  IconDeals,
  IconTickets,
  IconActivities,
  IconDocument,
  IconLogOut,
  IconShield,
  IconBarChart,
  IconSettings,
  IconGitBranch,
  IconBot,
  IconTasks,
} from '../icons/Icons';

export type NavView =
  | 'dashboard'
  | 'leads'
  | 'companies'
  | 'contacts'
  | 'deals'
  | 'tasks'
  | 'pipelines'
  | 'tickets'
  | 'activities'
  | 'documents'
  | 'analytics'
  | 'ai'
  | 'settings'
  | 'landing'
  | 'product'
  | 'solutions'
  | 'pricing'
  | 'company'
  | 'login'
  | 'signup'
  | 'forgot-password'
  | 'reset-password'
  | 'security-lab'
  | 'security-lab-scope'
  | 'security-lab-roe'
  | 'security-lab-findings'
  | 'security-lab-finding-new'
  | 'security-lab-finding-detail';

interface SidebarProps {
  currentView: NavView;
  onNavigate: (view: NavView) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate }) => {
  const { authData, logout } = useAuth();

  if (!authData) return null;

  interface NavItem {
    view: NavView;
    label: string;
    icon: React.ReactNode;
  }

  interface NavGroup {
    title: string;
    items: NavItem[];
  }

  const navGroups: NavGroup[] = [
    {
      title: 'WORKSPACE',
      items: [
        { view: 'dashboard', label: 'Dashboard', icon: <IconDashboard size={17} /> },
        { view: 'leads', label: 'Leads', icon: <IconLeads size={17} /> },
        { view: 'contacts', label: 'Contacts', icon: <IconContacts size={17} /> },
        { view: 'companies', label: 'Companies', icon: <IconCompanies size={17} /> },
        { view: 'deals', label: 'Deals', icon: <IconDeals size={17} /> },
        { view: 'tasks', label: 'Tasks', icon: <IconTasks size={17} /> },
        { view: 'pipelines', label: 'Pipelines', icon: <IconGitBranch size={17} /> },
        { view: 'tickets', label: 'Tickets', icon: <IconTickets size={17} /> },
        { view: 'activities', label: 'Activities', icon: <IconActivities size={17} /> },
        { view: 'documents', label: 'Documents', icon: <IconDocument size={17} /> },
        { view: 'analytics', label: 'Analytics', icon: <IconBarChart size={17} /> },
        { view: 'ai', label: 'AI Assistant', icon: <IconBot size={17} /> },
      ],
    },
    {
      title: 'ADMINISTRATION',
      items: [
        { view: 'settings', label: 'Settings', icon: <IconSettings size={17} /> },
      ],
    },
    {
      title: 'INTERNAL',
      items: [
        {
          view: 'security-lab',
          label: 'Security Lab',
          icon: <IconShield size={17} />,
        },
      ],
    },
  ];

  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <aside
      style={{
        width: '230px',
        backgroundColor: '#ffffff',
        color: '#0f172a',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        borderRight: '1px solid #e2e8f0',
        position: 'sticky',
        top: 0,
        flexShrink: 0,
        zIndex: 30,
      }}
    >
      {/* Brand Header */}
      <div
        onClick={() => onNavigate('dashboard')}
        style={{
          padding: '1.2rem 1.25rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.65rem',
          cursor: 'pointer',
        }}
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
            boxShadow: '0 2px 6px rgba(37, 99, 235, 0.35)',
            flexShrink: 0,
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
            fontSize: '1.05rem',
            letterSpacing: '-0.025em',
            color: '#0f172a',
          }}
        >
          BlueMoon Groups
        </div>
      </div>

      {/* Navigation List */}
      <nav
        style={{
          flex: 1,
          padding: '0.25rem 0.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
          overflowY: 'auto',
        }}
      >
        {navGroups.map((group) => (
          <div key={group.title}>
            <div
              style={{
                fontSize: '0.6875rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#94a3b8',
                padding: '0.25rem 0.75rem 0.35rem',
              }}
            >
              {group.title}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.125rem' }}>
              {group.items.map((item) => {
                const isActive =
                  currentView === item.view ||
                  (item.view === 'security-lab' && currentView.startsWith('security-lab'));

                return (
                  <button
                    key={item.view}
                    onClick={() => onNavigate(item.view)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.65rem',
                      width: '100%',
                      padding: '0.45rem 0.75rem',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: isActive ? '#eff6ff' : 'transparent',
                      color: isActive ? '#2563eb' : '#475569',
                      fontWeight: isActive ? 600 : 500,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.12s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                        e.currentTarget.style.color = '#0f172a';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = '#475569';
                      }
                    }}
                  >
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        color: isActive ? '#2563eb' : '#64748b',
                      }}
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Footer Profile & Popover */}
      <div
        style={{
          padding: '0.85rem 1rem',
          borderTop: '1px solid #f1f5f9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', overflow: 'hidden' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.75rem',
              flexShrink: 0,
            }}
          >
            {authData.user.firstName ? authData.user.firstName[0] : 'U'}
            {authData.user.lastName ? authData.user.lastName[0] : 'S'}
          </div>
          <div style={{ overflow: 'hidden', minWidth: 0 }}>
            <div
              style={{
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#0f172a',
                whiteSpace: 'nowrap',
                textOverflow: 'ellipsis',
                overflow: 'hidden',
                lineHeight: 1.2,
              }}
            >
              {authData.user.firstName} {authData.user.lastName}
            </div>
            <div
              style={{
                fontSize: '0.6875rem',
                color: '#64748b',
                whiteSpace: 'nowrap',
                textOverflow: 'ellipsis',
                overflow: 'hidden',
                marginTop: '1px',
              }}
            >
              {authData.role?.name || 'Administrator'}
            </div>
          </div>
        </div>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          title="Account Menu"
          style={{
            background: 'transparent',
            border: 'none',
            color: '#64748b',
            cursor: 'pointer',
            padding: '0.25rem 0.4rem',
            borderRadius: '4px',
            fontSize: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#f1f5f9';
            e.currentTarget.style.color = '#0f172a';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.color = '#64748b';
          }}
        >
          •••
        </button>

        {menuOpen && (
          <div
            style={{
              position: 'absolute',
              bottom: '100%',
              right: '0.75rem',
              width: '180px',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
              padding: '0.35rem',
              zIndex: 50,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
            }}
          >
            <button
              onClick={() => {
                setMenuOpen(false);
                onNavigate('settings');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 0.65rem',
                border: 'none',
                background: 'none',
                borderRadius: '6px',
                fontSize: '0.8125rem',
                color: '#334155',
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <IconSettings size={14} />
              Settings
            </button>
            <div style={{ height: '1px', backgroundColor: '#f1f5f9', margin: '0.2rem 0' }} />
            <button
              onClick={() => {
                setMenuOpen(false);
                logout();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 0.65rem',
                border: 'none',
                background: 'none',
                borderRadius: '6px',
                fontSize: '0.8125rem',
                color: '#ef4444',
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#fef2f2')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <IconLogOut size={14} />
              Sign Out
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
