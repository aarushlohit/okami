import { supabase } from './client';
import { RealtimeChannel } from '@supabase/supabase-js';

export function subscribeToOrgChanges(
  table: string,
  organizationId: string,
  callback: (payload: any) => void,
): () => void {
  const channel: RealtimeChannel = supabase
    .channel(`org-${table}-${organizationId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table,
        filter: `organization_id=eq.${organizationId}`,
      },
      (payload) => {
        callback(payload);
      },
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeToUserNotifications(
  userId: string,
  callback: (payload: any) => void,
): () => void {
  const channel: RealtimeChannel = supabase
    .channel(`user-notifications-${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        callback(payload);
      },
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
