import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { webviewStorage } from '#lib/auth/tokenStorage';

export interface SupabaseConfigStatus {
  ok: boolean;
  reason: string | null;
}

export function validateSupabaseConfig(
  url: string | undefined,
  key: string | undefined,
): SupabaseConfigStatus {
  const cleanUrl = (url ?? '').trim();
  const cleanKey = (key ?? '').trim();
  if (!cleanUrl) {
    return { ok: false, reason: 'Missing PUBLIC_SUPABASE_URL environment variable.' };
  }
  if (cleanUrl.includes('your-project-ref')) {
    return { ok: false, reason: 'PUBLIC_SUPABASE_URL is still set to the placeholder value.' };
  }
  try {
    const parsed = new URL(cleanUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, reason: 'PUBLIC_SUPABASE_URL must start with https://.' };
    }
  } catch {
    return { ok: false, reason: 'PUBLIC_SUPABASE_URL is not a valid URL.' };
  }
  if (!cleanKey || cleanKey === 'your-anon-key' || cleanKey === 'your-publishable-or-anon-key') {
    return { ok: false, reason: 'Missing PUBLIC_SUPABASE_PUBLISHABLE_KEY (or PUBLIC_SUPABASE_ANON_KEY).' };
  }
  return { ok: true, reason: null };
}

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
const supabaseAnonKey = (import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.PUBLIC_SUPABASE_ANON_KEY) as string | undefined;

export const supabaseConfigStatus = validateSupabaseConfig(supabaseUrl, supabaseAnonKey);
export const isSupabaseConfigured = supabaseConfigStatus.ok;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: webviewStorage,
      },
    });
  }
  return client;
}
