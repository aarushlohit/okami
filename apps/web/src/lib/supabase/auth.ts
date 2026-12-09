import { supabase } from './client';
import { AuthData, User, Organization, Role, MembershipSummary } from '../../types';

export interface SupabaseAuthResult {
  success: boolean;
  data?: AuthData;
  error?: string;
}

export function formatSupabaseError(err: unknown): string {
  if (!err) return 'An unexpected error occurred';
  if (typeof err === 'string') return err;
  if (
    err &&
    typeof err === 'object' &&
    'message' in err &&
    typeof (err as { message: unknown }).message === 'string'
  ) {
    const msg = (err as { message: string }).message;
    if (msg.includes('Invalid login credentials')) {
      return 'Invalid email address or password. Please verify your credentials.';
    }
    if (msg.includes('Email not confirmed')) {
      return 'Please verify your email address before signing in.';
    }
    if (msg.includes('User already registered')) {
      return 'An account with this email address already exists.';
    }
    if (msg.includes('Password should be')) {
      return 'Password is too weak. Please use at least 8 characters with numbers and symbols.';
    }
    return msg;
  }
  return 'Authentication service error. Please try again.';
}

export async function supabaseSignIn(email: string, pass: string): Promise<SupabaseAuthResult> {
  try {
    const { data: authResult, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: pass,
    });

    if (authError || !authResult.user) {
      return { success: false, error: formatSupabaseError(authError) };
    }

    const userId = authResult.user.id;

    // Fetch user profile
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', userId).single();

    // Fetch memberships and organization details
    const { data: membershipsData } = await supabase
      .from('organization_memberships')
      .select(
        `
        id,
        organization_id,
        role_id,
        status,
        organizations (id, name, slug),
        roles (id, name, permissions:role_permissions(permissions(code)))
      `,
      )
      .eq('user_id', userId)
      .eq('status', 'ACTIVE');

    const memberships: MembershipSummary[] = (membershipsData || []).map((m: any) => ({
      organizationId: m.organizations?.id || m.organization_id,
      organizationName: m.organizations?.name || 'Workspace',
      organizationSlug: m.organizations?.slug || 'workspace',
      roleId: m.role_id,
    }));

    const primaryMembership: any = membershipsData?.[0];
    const org: Organization = {
      id: primaryMembership?.organizations?.id || 'org_default',
      name: primaryMembership?.organizations?.name || 'My Workspace',
      slug: primaryMembership?.organizations?.slug || 'workspace',
    };

    const rolePerms = (primaryMembership?.roles?.permissions || [])
      .map((p: any) => p.permissions?.code)
      .filter(Boolean);
    const role: Role = {
      id: primaryMembership?.roles?.id || 'role_member',
      name: primaryMembership?.roles?.name || 'Member',
      permissions: rolePerms.length > 0 ? rolePerms : ['*'],
    };

    const user: User = {
      id: userId,
      email: authResult.user.email || email,
      firstName:
        profile?.first_name || authResult.user.user_metadata?.first_name || email.split('@')[0],
      lastName: profile?.last_name || authResult.user.user_metadata?.last_name || '',
      avatarUrl: profile?.avatar_url,
      isSuperAdmin: profile?.is_super_admin || false,
    };

    return {
      success: true,
      data: {
        user,
        organization: org,
        role,
        memberships,
      },
    };
  } catch (err: unknown) {
    return { success: false, error: formatSupabaseError(err) };
  }
}

export async function supabaseSignUp(params: {
  fullName: string;
  email: string;
  pass: string;
  orgName: string;
}): Promise<SupabaseAuthResult> {
  try {
    const parts = params.fullName.trim().split(' ');
    const firstName = parts[0] || 'User';
    const lastName = parts.slice(1).join(' ') || '';

    const { data: authResult, error: authError } = await supabase.auth.signUp({
      email: params.email.trim(),
      password: params.pass,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          organization_name: params.orgName.trim(),
        },
      },
    });

    if (authError || !authResult.user) {
      return { success: false, error: formatSupabaseError(authError) };
    }

    const userId = authResult.user.id;

    // Create profile
    await supabase.from('profiles').upsert({
      id: userId,
      email: params.email.trim(),
      first_name: firstName,
      last_name: lastName,
      is_super_admin: false,
    });

    // Create organization
    const orgSlug = params.orgName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 30);

    const { data: orgData } = await supabase
      .from('organizations')
      .insert({
        name: params.orgName.trim(),
        slug: `${orgSlug}-${Date.now().toString(36)}`,
        status: 'ACTIVE',
      })
      .select()
      .single();

    const orgId = orgData?.id;

    // Fetch or create Admin role
    const { data: adminRole } = await supabase
      .from('roles')
      .select('id, name')
      .eq('name', 'Administrator')
      .limit(1)
      .single();

    const roleId = adminRole?.id;

    if (orgId && roleId) {
      await supabase.from('organization_memberships').insert({
        organization_id: orgId,
        user_id: userId,
        role_id: roleId,
        status: 'ACTIVE',
      });
    }

    return {
      success: true,
      data: {
        user: {
          id: userId,
          email: params.email,
          firstName,
          lastName,
          isSuperAdmin: false,
        },
        organization: {
          id: orgId || 'org_new',
          name: params.orgName,
          slug: orgSlug,
        },
        role: {
          id: roleId || 'role_admin',
          name: 'Administrator',
          permissions: ['*'],
        },
        memberships: orgId
          ? [
              {
                organizationId: orgId,
                organizationName: params.orgName,
                organizationSlug: orgSlug,
                roleId: roleId || 'role_admin',
              },
            ]
          : [],
      },
    };
  } catch (err: unknown) {
    return { success: false, error: formatSupabaseError(err) };
  }
}

export async function supabaseSignOut(): Promise<void> {
  await supabase.auth.signOut();
}

export async function supabaseResetPassword(
  email: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return { success: false, error: formatSupabaseError(error) };
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: formatSupabaseError(err) };
  }
}

export async function supabaseUpdatePassword(
  newPassword: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { success: false, error: formatSupabaseError(error) };
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: formatSupabaseError(err) };
  }
}
