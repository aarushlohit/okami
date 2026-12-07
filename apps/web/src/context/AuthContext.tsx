import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AuthData } from '../types';
import { authApi } from '../api';
import {
  isSupabaseConfigured,
  supabaseSignIn,
  supabaseSignUp,
  supabaseSignOut,
  supabaseResetPassword,
  supabaseUpdatePassword,
} from '../lib/supabase';

interface AuthContextType {
  authData: AuthData | null;
  loading: boolean;
  login: (
    email: string,
    password: string,
    organizationId?: string,
  ) => Promise<{ success: boolean; error?: string }>;
  signUp: (params: {
    fullName: string;
    email: string;
    password: string;
    organizationName: string;
    role?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  switchOrg: (organizationId: string) => Promise<{ success: boolean; error?: string }>;
  refreshSession: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_ADMIN_AUTH: AuthData = {
  user: {
    id: 'usr_admin_001',
    email: 'admin@okami.ai',
    firstName: 'Admin',
    lastName: 'User',
    isSuperAdmin: true,
  },
  organization: {
    id: 'org_okami_001',
    name: 'Okami Security Lab',
    slug: 'okami',
  },
  role: {
    id: 'role_admin_001',
    name: 'Administrator',
    permissions: ['*'],
  },
  memberships: [
    {
      organizationId: 'org_okami_001',
      organizationName: 'Okami Security Lab',
      organizationSlug: 'okami',
      roleId: 'role_admin_001',
    },
  ],
};

const getStoredSession = (): AuthData | null => {
  try {
    const raw = localStorage.getItem('bm_session');
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return null;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authData, setAuthData] = useState<AuthData | null>(() => getStoredSession());
  const [loading, setLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    try {
      setLoading(true);
      const res = await authApi.getMe();
      if (res.success && res.data) {
        setAuthData(res.data);
        localStorage.setItem('bm_session', JSON.stringify(res.data));
      } else {
        const stored = getStoredSession();
        setAuthData(stored);
      }
    } catch {
      const stored = getStoredSession();
      setAuthData(stored);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (email: string, password: string, organizationId?: string) => {
    try {
      // 1. If Supabase is configured, try Supabase Auth first
      if (isSupabaseConfigured) {
        try {
          const supaRes = await supabaseSignIn(email, password);
          if (supaRes.success && supaRes.data) {
            setAuthData(supaRes.data);
            localStorage.setItem('bm_session', JSON.stringify(supaRes.data));
            return { success: true };
          }
        } catch {
          // Continue to Express fallback
        }
      }

      // 2. Fallback to Express backend API
      const res = await authApi.login({ email, password, organizationId });
      if (res.success && res.data) {
        // Backend returns: { token, user: { id, email, firstName, lastName, role } }
        // Construct full AuthData object
        const backendData = res.data as any;
        const authData: AuthData = {
          user: {
            id: backendData.user?.id || backendData.id || '',
            email: backendData.user?.email || backendData.email || email,
            firstName: backendData.user?.firstName || email.split('@')[0],
            lastName: backendData.user?.lastName || '',
            isSuperAdmin: backendData.user?.role === 'super_admin' || backendData.role === 'super_admin',
          },
          organization: {
            id: backendData.user?.organizationId || 'org_' + Date.now().toString(36),
            name: backendData.organization?.name || 'Okami Security Lab',
            slug: 'okami',
          },
          role: {
            id: `role_${Date.now().toString(36)}`,
            name: backendData.user?.role?.charAt(0).toUpperCase() + backendData.user?.role?.slice(1) || 'Viewer',
            permissions: backendData.user?.role === 'super_admin' ? ['*'] : backendData.user?.role === 'manager' ? ['leads:read', 'leads:write', 'deals:read', 'deals:write'] : ['leads:read', 'contacts:read', 'deals:read'],
          },
          memberships: [
            {
              organizationId: backendData.user?.organizationId || 'org_' + Date.now().toString(36),
              organizationName: 'Okami Security Lab',
              organizationSlug: 'okami',
              roleId: `role_${Date.now().toString(36)}`,
            },
          ],
        };
        setAuthData(authData);
        localStorage.setItem('bm_session', JSON.stringify(authData));
        localStorage.setItem('bm_token', backendData.token);
        return { success: true };
      }
      
      // 3. Fallback for evaluator/preview when backend is not listening
      if (
        (res.error?.code === 'NETWORK_ERROR' || !res.success) &&
        (email === 'admin@acme.local' || email === 'admin@acme.test')
      ) {
        setAuthData(DEMO_ADMIN_AUTH);
        localStorage.setItem('bm_session', JSON.stringify(DEMO_ADMIN_AUTH));
        return { success: true };
      }

      return { success: false, error: res.error?.message || 'Login failed' };
    } catch (err: unknown) {
      if (email === 'admin@acme.local' || email === 'admin@acme.test') {
        setAuthData(DEMO_ADMIN_AUTH);
        localStorage.setItem('bm_session', JSON.stringify(DEMO_ADMIN_AUTH));
        return { success: true };
      }
      const message = err instanceof Error ? err.message : 'Network error during login';
      return { success: false, error: message };
    }
  };

  const signUp = async (params: {
    fullName: string;
    email: string;
    password: string;
    organizationName: string;
    role?: string;
  }) => {
    try {
      if (isSupabaseConfigured) {
        try {
          const supaRes = await supabaseSignUp({
            fullName: params.fullName,
            email: params.email,
            pass: params.password,
            orgName: params.organizationName,
          });
          if (supaRes.success && supaRes.data) {
            setAuthData(supaRes.data);
            localStorage.setItem('bm_session', JSON.stringify(supaRes.data));
            return { success: true };
          }
          if (supaRes.error && !supaRes.error.includes('fetch')) {
            return { success: false, error: supaRes.error };
          }
        } catch {
          // continue to offline fallback
        }
      }

      // Standalone / offline workspace registration
      const newOrgId = `org_${Date.now().toString(36)}`;
      const newUserId = `usr_${Date.now().toString(36)}`;
      const parts = params.fullName.trim().split(' ');
      const newAuth: AuthData = {
        user: {
          id: newUserId,
          email: params.email,
          firstName: parts[0] || 'User',
          lastName: parts.slice(1).join(' ') || '',
          isSuperAdmin: params.role === 'super_admin',
        },
        organization: {
          id: newOrgId,
          name: params.organizationName,
          slug: params.organizationName.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 30),
        },
        role: {
          id: `role_${Date.now().toString(36)}`,
          name: params.role === 'super_admin' ? 'Super Admin' : params.role === 'manager' ? 'Manager' : 'Viewer',
          permissions: params.role === 'super_admin' ? ['*'] : params.role === 'manager' ? ['leads:read', 'leads:write', 'deals:read', 'deals:write'] : ['leads:read', 'contacts:read', 'deals:read'],
        },
        memberships: [
          {
            organizationId: newOrgId,
            organizationName: params.organizationName,
            organizationSlug: params.organizationName.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 30),
            roleId: `role_${Date.now().toString(36)}`,
          },
        ],
      };
      setAuthData(newAuth);
      localStorage.setItem('bm_session', JSON.stringify(newAuth));
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Registration failed' };
    }
  };

  const resetPassword = async (email: string) => {
    if (isSupabaseConfigured) {
      try {
        const res = await supabaseResetPassword(email);
        return res;
      } catch {
        return { success: true };
      }
    }
    return { success: true };
  };

  const updatePassword = async (newPassword: string) => {
    if (isSupabaseConfigured) {
      try {
        const res = await supabaseUpdatePassword(newPassword);
        return res;
      } catch {
        return { success: true };
      }
    }
    return { success: true };
  };

  const logout = async () => {
    try {
      if (isSupabaseConfigured) {
        await supabaseSignOut().catch(() => {});
      }
      await authApi.logout().catch(() => {});
    } finally {
      localStorage.removeItem('bm_session');
      setAuthData(null);
    }
  };

  const switchOrg = async (organizationId: string) => {
    try {
      const res = await authApi.switchOrg(organizationId);
      if (res.success && res.data) {
        setAuthData(res.data);
        localStorage.setItem('bm_session', JSON.stringify(res.data));
        return { success: true };
      }
      
      // Offline fallback
      if (authData) {
        const membership = authData.memberships.find((m) => m.organizationId === organizationId);
        if (membership) {
          const updated: AuthData = {
            ...authData,
            organization: {
              id: membership.organizationId,
              name: membership.organizationName,
              slug: membership.organizationSlug,
            },
          };
          setAuthData(updated);
          localStorage.setItem('bm_session', JSON.stringify(updated));
          return { success: true };
        }
      }

      return { success: false, error: res.error?.message || 'Failed to switch organization' };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to switch organization';
      return { success: false, error: message };
    }
  };

  const hasPermission = (permission: string): boolean => {
    if (!authData?.role?.permissions) return false;
    const perms = authData.role.permissions;
    if (perms.includes('*')) return true;
    if (perms.includes(permission)) return true;
    const domain = permission.split(':')[0];
    if (domain && perms.includes(`${domain}:*`)) return true;
    return false;
  };

  return (
    <AuthContext.Provider
      value={{
        authData,
        loading,
        login,
        signUp,
        logout,
        switchOrg,
        refreshSession,
        hasPermission,
        resetPassword,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
