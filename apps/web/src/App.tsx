import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { Sidebar, NavView } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { GlobalSearchModal } from './components/search/GlobalSearchModal';

// Marketing & Auth Views
import { LandingPage } from './features/marketing/LandingPage';
import { MarketingSubPages } from './features/marketing/MarketingSubPages';
import { LoginView } from './features/auth/LoginView';
import { SignupView } from './features/auth/SignupView';
import { PasswordResetView } from './features/auth/PasswordResetView';

// CRM Views
import { DashboardView } from './features/dashboard/DashboardView';
import { LeadsView } from './features/leads/LeadsView';
import { CompaniesView } from './features/companies/CompaniesView';
import { ContactsView } from './features/contacts/ContactsView';
import { DealsView } from './features/deals/DealsView';
import { TasksView } from './features/tasks/TasksView';
import { PipelinesView } from './features/pipelines/PipelinesView';
import { TicketsView } from './features/tickets/TicketsView';
import { ActivitiesView } from './features/activities/ActivitiesView';
import { DocumentsView } from './features/documents/DocumentsView';
import { AnalyticsView } from './features/analytics/AnalyticsView';
import { AiAssistantView } from './features/ai/AiAssistantView';
import { SettingsView } from './features/settings/SettingsView';

// Student Security Lab Views
import { SecurityLabOverviewView } from './features/securityLab/SecurityLabOverviewView';
import { SecurityLabScopeView } from './features/securityLab/SecurityLabScopeView';
import { SecurityLabRoeView } from './features/securityLab/SecurityLabRoeView';
import { SecurityLabFindingsView } from './features/securityLab/SecurityLabFindingsView';
import { SecurityLabNewFindingView } from './features/securityLab/SecurityLabNewFindingView';
import { SecurityLabFindingDetailView } from './features/securityLab/SecurityLabFindingDetailView';

type ViewParams = { findingId?: string };

const viewToPath = (view: NavView, params?: ViewParams): string => {
  switch (view) {
    case 'landing':
      return '/';
    case 'login':
      return '/login';
    case 'signup':
      return '/signup';
    case 'forgot-password':
      return '/forgot-password';
    case 'reset-password':
      return '/reset-password';
    case 'product':
      return '/product';
    case 'solutions':
      return '/solutions';
    case 'pricing':
      return '/pricing';
    case 'company':
      return '/company';
    case 'dashboard':
      return '/dashboard';
    case 'leads':
      return '/leads';
    case 'companies':
      return '/companies';
    case 'contacts':
      return '/contacts';
    case 'deals':
      return '/deals';
    case 'tasks':
      return '/tasks';
    case 'pipelines':
      return '/pipelines';
    case 'tickets':
      return '/tickets';
    case 'activities':
      return '/activities';
    case 'documents':
      return '/documents';
    case 'analytics':
      return '/analytics';
    case 'ai':
      return '/ai';
    case 'settings':
      return '/settings';
    case 'security-lab':
      return '/security-lab';
    case 'security-lab-scope':
      return '/security-lab/scope';
    case 'security-lab-roe':
      return '/security-lab/roe';
    case 'security-lab-findings':
      return '/security-lab/findings';
    case 'security-lab-finding-new':
      return '/security-lab/findings/new';
    case 'security-lab-finding-detail':
      return params?.findingId
        ? `/security-lab/findings/${params.findingId}`
        : '/security-lab/findings';
    default:
      return '/dashboard';
  }
};

const pathToView = (pathname: string): { view: NavView; findingId?: string } => {
  const clean = pathname.replace(/\/$/, '') || '/';
  if (clean === '/' || clean === '') return { view: 'landing' };
  if (clean === '/login') return { view: 'login' };
  if (clean === '/signup') return { view: 'signup' };
  if (clean === '/forgot-password') return { view: 'forgot-password' };
  if (clean === '/reset-password') return { view: 'reset-password' };
  if (clean === '/product') return { view: 'product' };
  if (clean === '/solutions') return { view: 'solutions' };
  if (clean === '/pricing') return { view: 'pricing' };
  if (clean === '/company') return { view: 'company' };
  if (clean === '/dashboard') return { view: 'dashboard' };
  if (clean === '/leads') return { view: 'leads' };
  if (clean === '/companies') return { view: 'companies' };
  if (clean === '/contacts') return { view: 'contacts' };
  if (clean === '/deals') return { view: 'deals' };
  if (clean === '/tasks') return { view: 'tasks' };
  if (clean === '/pipelines') return { view: 'pipelines' };
  if (clean === '/tickets') return { view: 'tickets' };
  if (clean === '/activities') return { view: 'activities' };
  if (clean === '/documents') return { view: 'documents' };
  if (clean === '/analytics') return { view: 'analytics' };
  if (clean === '/ai') return { view: 'ai' };
  if (clean === '/settings') return { view: 'settings' };
  if (clean === '/security-lab') return { view: 'security-lab' };
  if (clean === '/security-lab/scope') return { view: 'security-lab-scope' };
  if (clean === '/security-lab/roe') return { view: 'security-lab-roe' };
  if (clean === '/security-lab/findings') return { view: 'security-lab-findings' };
  if (clean === '/security-lab/findings/new') return { view: 'security-lab-finding-new' };
  if (clean.startsWith('/security-lab/findings/')) {
    const id = clean.split('/security-lab/findings/')[1];
    return { view: 'security-lab-finding-detail', findingId: id };
  }
  return { view: 'dashboard' };
};

const MainShell: React.FC = () => {
  const { authData, loading } = useAuth();
  const [currentView, setCurrentView] = useState<NavView>(() => {
    const { view } = pathToView(window.location.pathname);
    return view;
  });
  const [selectedFindingId, setSelectedFindingId] = useState<string | undefined>(() => {
    const { findingId } = pathToView(window.location.pathname);
    return findingId;
  });
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Sync with browser URL navigation
  const handleNavigate = (view: NavView, params?: ViewParams) => {
    if (params?.findingId) {
      setSelectedFindingId(params.findingId);
    }
    setCurrentView(view);
    const newPath = viewToPath(view, params);
    if (window.location.pathname !== newPath) {
      window.history.pushState(null, '', newPath);
    }
  };

  useEffect(() => {
    const onPopState = () => {
      const parsed = pathToView(window.location.pathname);
      if (parsed.findingId) setSelectedFindingId(parsed.findingId);
      setCurrentView(parsed.view);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        <div
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            backgroundColor: '#2563eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: '1.25rem',
            marginBottom: '1rem',
            boxShadow: '0 8px 24px rgba(37, 99, 235, 0.4)',
          }}
        >
          BM
        </div>
        <div style={{ fontSize: '1rem', fontWeight: 600 }}>Connecting to BlueMoon CRM...</div>
        <div style={{ fontSize: '0.8125rem', color: '#94a3b8', marginTop: '0.25rem' }}>
          Verifying security context and session tokens
        </div>
      </div>
    );
  }

  // Public Marketing Views (accessible without login)
  if (currentView === 'landing') {
    return <LandingPage onNavigate={handleNavigate} />;
  }

  if (
    currentView === 'product' ||
    currentView === 'solutions' ||
    currentView === 'pricing' ||
    currentView === 'company'
  ) {
    return <MarketingSubPages page={currentView} onNavigate={handleNavigate} />;
  }

  if (currentView === 'signup') {
    return <SignupView onNavigate={handleNavigate} />;
  }

  if (currentView === 'forgot-password') {
    return <PasswordResetView onNavigate={handleNavigate} />;
  }

  if (currentView === 'reset-password') {
    return <PasswordResetView onNavigate={handleNavigate} isUpdateMode={true} />;
  }

  // Unauthenticated user attempting to access private CRM view
  if (!authData) {
    return <LoginView onNavigate={handleNavigate} />;
  }

  // Logged-in user requesting login view -> redirect to dashboard
  if (currentView === 'login') {
    return (
      <div
        style={{
          display: 'flex',
          minHeight: '100vh',
          backgroundColor: '#f8fafc',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        }}
      >
        <Sidebar currentView="dashboard" onNavigate={handleNavigate} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <Header
            currentView="dashboard"
            onOpenSearch={() => setIsSearchOpen(true)}
            onNavigate={handleNavigate}
          />
          <main style={{ flex: 1, overflowY: 'auto' }}>
            <DashboardView onNavigate={handleNavigate} />
          </main>
        </div>
        <GlobalSearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          onNavigate={handleNavigate}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        backgroundColor: '#f8fafc',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}
    >
      <Sidebar currentView={currentView} onNavigate={handleNavigate} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Header
          currentView={currentView}
          onOpenSearch={() => setIsSearchOpen(true)}
          onNavigate={handleNavigate}
        />

        <main style={{ flex: 1, overflowY: 'auto' }}>
          {currentView === 'dashboard' && <DashboardView onNavigate={handleNavigate} />}
          {currentView === 'ai' && <AiAssistantView />}
          {currentView === 'leads' && <LeadsView />}
          {currentView === 'companies' && <CompaniesView />}
          {currentView === 'contacts' && <ContactsView />}
          {currentView === 'deals' && <DealsView />}
          {currentView === 'tasks' && <TasksView />}
          {currentView === 'pipelines' && <PipelinesView onNavigate={handleNavigate} />}
          {currentView === 'tickets' && <TicketsView />}
          {currentView === 'documents' && <DocumentsView />}
          {currentView === 'activities' && <ActivitiesView />}
          {currentView === 'analytics' && <AnalyticsView />}
          {currentView === 'settings' && <SettingsView onNavigate={handleNavigate} />}

          {/* Student Security Lab Views */}
          {currentView === 'security-lab' && (
            <SecurityLabOverviewView onNavigate={handleNavigate} />
          )}
          {currentView === 'security-lab-scope' && (
            <SecurityLabScopeView onNavigate={handleNavigate} />
          )}
          {currentView === 'security-lab-roe' && <SecurityLabRoeView onNavigate={handleNavigate} />}
          {currentView === 'security-lab-findings' && (
            <SecurityLabFindingsView onNavigate={handleNavigate} />
          )}
          {currentView === 'security-lab-finding-new' && (
            <SecurityLabNewFindingView onNavigate={handleNavigate} />
          )}
          {currentView === 'security-lab-finding-detail' && (
            <SecurityLabFindingDetailView
              findingId={selectedFindingId}
              onNavigate={handleNavigate}
            />
          )}


        </main>
      </div>

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={handleNavigate}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <ToastProvider>
        <MainShell />
      </ToastProvider>
    </AuthProvider>
  );
};
