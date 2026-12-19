import { idbClearAll } from '#lib/db/idb';
import { getSupabase, isSupabaseConfigured } from '#lib/db/supabase';
import type { AuthProvider, AuthResult, AuthUser } from './providers';

const LOCAL_USER_KEY = 'trackfuel_local_user_id';

function getOrCreateLocalUserId(): string {
  if (typeof localStorage === 'undefined') return 'local-user';
  const existing = localStorage.getItem(LOCAL_USER_KEY);
  if (existing) return existing;
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `local-${crypto.randomUUID()}`
      : `local-${Date.now()}`;
  localStorage.setItem(LOCAL_USER_KEY, id);
  return id;
}

/**
 * Email + password provider backed by Supabase Auth (PKCE).
 * Future Google OAuth provider can implement `AuthProvider` and be registered here.
 */
export const emailPasswordProvider: AuthProvider = {
  id: 'email',
  async signIn(credentials): Promise<AuthResult> {
    const supabase = getSupabase();
    if (!supabase || !credentials) {
      return { user: null, error: 'Cloud auth is not configured yet.' };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.email.trim(),
      password: credentials.password,
    });
    if (error || !data.user) {
      return { user: null, error: error?.message ?? 'Sign in failed.' };
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? null,
        providers: ['email'],
        isLocalOnly: false,
      },
      error: null,
    };
  },
  async signUp(credentials): Promise<AuthResult> {
    const supabase = getSupabase();
    if (!supabase) {
      return { user: null, error: 'Cloud auth is not configured yet.' };
    }
    const { data, error } = await supabase.auth.signUp({
      email: credentials.email.trim(),
      password: credentials.password,
    });
    if (error) {
      return { user: null, error: error.message };
    }
    if (!data.user) {
      return { user: null, error: 'Could not create account.' };
    }
    if (!data.session) {
      return {
        user: null,
        error: null,
        needsEmailConfirmation: true,
      };
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? null,
        providers: ['email'],
        isLocalOnly: false,
      },
      error: null,
    };
  },
};

class AuthState {
  user = $state<AuthUser | null>(null);
  initialized = $state(false);
  isConfigured = isSupabaseConfigured;

  async init(): Promise<void> {
    if (this.initialized) return;
    const supabase = getSupabase();
    if (!supabase) {
      // Allow immediate solo offline testing until Supabase env vars are provided
      this.user = {
        id: getOrCreateLocalUserId(),
        email: null,
        providers: [],
        isLocalOnly: true,
      };
      this.initialized = true;
      return;
    }

    const { data } = await supabase.auth.getSession();
    if (data.session?.user) {
      this.user = {
        id: data.session.user.id,
        email: data.session.user.email ?? null,
        providers: ['email'],
        isLocalOnly: false,
      };
    } else {
      this.user = null;
    }

    supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        this.user = {
          id: session.user.id,
          email: session.user.email ?? null,
          providers: ['email'],
          isLocalOnly: false,
        };
      } else {
        this.user = null;
      }
    });

    this.initialized = true;
  }

  async signInWithEmail(email: string, password: string): Promise<AuthResult> {
    const res = await emailPasswordProvider.signIn({ email, password });
    if (res.user) this.user = res.user;
    return res;
  }

  async signUpWithEmail(email: string, password: string): Promise<AuthResult> {
    const res = await emailPasswordProvider.signUp!({ email, password });
    if (res.user) this.user = res.user;
    return res;
  }

  continueLocalOnly(): void {
    this.user = {
      id: getOrCreateLocalUserId(),
      email: null,
      providers: [],
      isLocalOnly: true,
    };
  }

  async signOut(): Promise<void> {
    const supabase = getSupabase();
    if (supabase) await supabase.auth.signOut();
    this.user = null;
  }

  async deleteAccount(): Promise<{ error: string | null }> {
    const supabase = getSupabase();
    if (supabase && this.user && !this.user.isLocalOnly) {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) return { error: error.message };
      await supabase.auth.signOut();
    }
    await idbClearAll();
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LOCAL_USER_KEY);
    }
    this.user = null;
    return { error: null };
  }
}

export const authState = new AuthState();
