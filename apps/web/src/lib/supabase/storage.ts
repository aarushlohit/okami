import { supabase } from './client';

export async function uploadCrmDocument(params: {
  file: File;
  organizationId: string;
  userId: string;
}): Promise<{ success: boolean; path?: string; error?: string }> {
  try {
    const fileExt = params.file.name.split('.').pop() || 'dat';
    const cleanFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
    const storagePath = `${params.organizationId}/${cleanFileName}`;

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(storagePath, params.file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      return { success: false, error: uploadError.message };
    }

    // Insert metadata record in documents table
    const { error: dbError } = await supabase.from('documents').insert({
      organization_id: params.organizationId,
      owner_id: params.userId,
      filename: params.file.name,
      storage_path: storagePath,
      mime_type: params.file.type || 'application/octet-stream',
      size_bytes: params.file.size,
      is_restricted: false,
    });

    if (dbError) {
      return { success: false, error: dbError.message };
    }

    return { success: true, path: storagePath };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Upload failed';
    return { success: false, error: message };
  }
}

export async function getDocumentSignedUrl(storagePath: string): Promise<string | null> {
  try {
    const { data, error } = await supabase.storage
      .from('documents')
      .createSignedUrl(storagePath, 300); // 5 minutes expiry

    if (error || !data) return null;
    return data.signedUrl;
  } catch {
    return null;
  }
}
