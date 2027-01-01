import type { User } from '@supabase/supabase-js';
import { APP_NAME } from '#lib/brand';
import { idbClearAll, idbClearSyncedCache } from '#lib/db/idb';
import { getSupabase, isSupabaseConfigured, supabaseConfigStatus } from '#lib/db/supabase';
import type { AuthIdentitySummary, AuthProvider, AuthProviderId, AuthResult, AuthUser } from './providers';
import {
  canUnlinkIdentity,
  ClientRateLimiter,
  isAllowedRedirectPath,
  mapAuthError,
  mapAuthErrorDetailed,
  resolveOAuthCallbackUrl,
} from './security';

const authRateLimiter = new ClientRateLimiter(6, 60_000);

function mapSupabaseUser(u: User, aal: 'aal1' | 'aal2' = 'aal1'): AuthUser {
  const identities: AuthIdentitySummary[] = (u.identities ?? []).map((i) => ({
    id: i.id,
    provider: i.provider,
    email: (i.identity_data?.email as string | undefined) ?? u.email ?? undefined,
  }));
  const providers = [...new Set(identities.map((i) => i.provider as AuthProviderId))];
  if (providers.length === 0) providers.push('email');
  return {
    id: u.id,
    email: u.email ?? null,
    displayName: (u.user_metadata?.full_name as string | undefined) ?? (u.user_metadata?.name as string | undefined) ?? null,
    avatarUrl: (u.user_metadata?.avatar_url as string | undefined) ?? null,
    providers,
    identities,
    aal,
    isLocalOnly: false,
  };
}

function callbackUrl(nextPath = '/'): string {
  const safeNext = isAllowedRedirectPath(nextPath);
  if (typeof window === 'undefined') return resolveOAuthCallbackUrl('');
  try {
    sessionStorage.setItem('gainline_auth_next', safeNext);
  } catch {
    // Ignore storage errors
  }
  return resolveOAuthCallbackUrl(window.location.origin);
}

export const emailPasswordProvider: AuthProvider = {
  id: 'email',
  async signIn(credentials): Promise<AuthResult> {
    const rl = authRateLimiter.check();
    if (!rl.allowed) {
      return { user: null, error: `Too many attempts. Please wait ${rl.retryAfterSec}s.` };
    }
    const supabase = getSupabase();
    if (!supabase || !credentials) {
      return { user: null, error: 'Cloud auth is not configured yet.' };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.email.trim(),
      password: credentials.password,
      options: credentials.captchaToken ? { captchaToken: credentials.captchaToken } : undefined,
    });
    if (error || !data.user) {
      return { user: null, error: error?.message ?? 'Invalid login credentials' };
    }
    return { user: mapSupabaseUser(data.user), error: null };
  },
  async signUp(credentials): Promise<AuthResult> {
    const rl = authRateLimiter.check();
    if (!rl.allowed) {
      return { user: null, error: `Too many attempts. Please wait ${rl.retryAfterSec}s.` };
    }
    const supabase = getSupabase();
    if (!supabase) {
      return { user: null, error: 'Cloud auth is not configured yet.' };
    }
    const cleanName = credentials.displayName?.trim();
    const { data, error } = await supabase.auth.signUp({
      email: credentials.email.trim(),
      password: credentials.password,
      options: {
        emailRedirectTo: credentials.redirectTo ?? callbackUrl('/onboarding'),
        captchaToken: credentials.captchaToken,
        ...(cleanName ? { data: { full_name: cleanName } } : {}),
      },
    });
    if (error) {
      return { user: null, error: error.message };
    }
    if (!data.user) {
      return { user: null, error: 'Could not create account.' };
    }
    if (!data.session) {
      return { user: null, error: null, needsEmailConfirmation: true };
    }
    return { user: mapSupabaseUser(data.user), error: null };
  },
};

export const googleOAuthProvider: AuthProvider = {
  id: 'google',
  async signIn(opts): Promise<AuthResult> {
    const supabase = getSupabase();
    if (!supabase) return { user: null, error: 'Cloud auth is not configured yet.' };
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: opts?.redirectTo ?? callbackUrl('/'),
        queryParams: { access_type: 'offline', prompt: 'select_account' },
      },
    });
    if (error) return { user: null, error: error.message };
    return { user: null, error: null };
  },
  async linkAccount(opts): Promise<{ error: string | null }> {
    const supabase = getSupabase();
    if (!supabase) return { error: 'Cloud auth is not configured yet.' };
    const { error } = await supabase.auth.linkIdentity({
      provider: 'google',
      options: { redirectTo: opts?.redirectTo ?? callbackUrl('/settings') },
    });
    return { error: error ? mapAuthError(error.message) : null };
  },
};

class AuthState {
  user = $state<AuthUser | null>(null);
  initialized = $state(false);
  sessionExpired = $state(false);
  isConfigured = isSupabaseConfigured;
  configError = supabaseConfigStatus.reason;
  lastErrorCode = $state<string | null>(null);
  turnstileSiteKey = (import.meta.env.PUBLIC_TURNSTILE_SITE_KEY as string | undefined) ?? '';
  private initPromise: Promise<void> | null = null;
  private authListenerRegistered = false;

  private recordError(context: string, rawMsg: string | null | undefined): string {
    const mapped = mapAuthErrorDetailed(rawMsg);
    this.lastErrorCode = mapped.code;
    console.error(`[GainLine Auth ${mapped.code}] ${context}: ${rawMsg ?? 'unknown'}`);
    return mapped.message;
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      try {
        const supabase = getSupabase();
        if (!supabase) {
          this.user = null;
          return;
        }

        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Auth session check timed out.')), 10_000),
        );
        const { data, error } = await Promise.race([sessionPromise, timeoutPromise]);
        if (error) {
          this.recordError('getSession', error.message);
          this.sessionExpired = true;
          this.user = null;
        } else if (data.session?.user) {
          this.user = mapSupabaseUser(data.session.user);
          void this.refreshAal();
        } else {
          this.user = null;
        }

        if (!this.authListenerRegistered) {
          this.authListenerRegistered = true;
          supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
              this.sessionExpired = false;
            }
            if (event === 'SIGNED_OUT') {
              this.user = null;
              return;
            }
            if (session?.user) {
              this.user = mapSupabaseUser(session.user);
              void this.refreshAal();
            } else {
              this.user = null;
            }
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err ?? 'Session initialization failed');
        this.recordError('init', msg);
        this.user = null;
      } finally {
        this.initialized = true;
      }
    })();
    return this.initPromise;
  }

  async refreshAal(): Promise<'aal1' | 'aal2'> {
    const supabase = getSupabase();
    if (!supabase) return 'aal1';
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const aal = (data?.currentLevel === 'aal2' ? 'aal2' : 'aal1') as 'aal1' | 'aal2';
    if (this.user) this.user = { ...this.user, aal };
    return aal;
  }

  async refreshSession(): Promise<void> {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data, error } = await supabase.auth.getSession();
    if (!error && data.session?.user) {
      this.user = mapSupabaseUser(data.session.user);
      void this.refreshAal();
    }
  }

  async signInWithEmail(email: string, password: string, captchaToken?: string): Promise<AuthResult> {
    this.lastErrorCode = null;
    const res = await emailPasswordProvider.signIn({ email, password, captchaToken });
    if (res.error) return { ...res, error: this.recordError('signInWithEmail', res.error) };
    if (res.user) this.user = res.user;
    return res;
  }

  async signUpWithEmail(
    email: string,
    password: string,
    nextPath = '/onboarding',
    captchaToken?: string,
    displayName?: string,
  ): Promise<AuthResult> {
    this.lastErrorCode = null;
    const res = await emailPasswordProvider.signUp!({
      email,
      password,
      displayName,
      captchaToken,
      redirectTo: callbackUrl(nextPath),
    });
    if (res.error) return { ...res, error: this.recordError('signUpWithEmail', res.error) };
    if (res.user) this.user = res.user;
    return res;
  }

  async signInWithGoogle(nextPath = '/'): Promise<{ error: string | null; signedInDirectly?: boolean }> {
    this.lastErrorCode = null;
    try {
      const { Capacitor } = await import('@capacitor/core');
      if (Capacitor.isNativePlatform()) {
        const supabase = getSupabase();
        if (!supabase) return { error: 'Cloud auth is not configured yet.' };
        const webClientId = import.meta.env.PUBLIC_GOOGLE_WEB_CLIENT_ID as string | undefined;
        const { nativeGoogleIdToken, openSystemBrowser } = await import('#lib/platform/capacitor');
        try {
          const idToken = await nativeGoogleIdToken(webClientId);
          if (idToken) {
            const { data, error } = await supabase.auth.signInWithIdToken({
              provider: 'google',
              token: idToken,
            });
            if (error) return { error: this.recordError('signInWithGoogle:idToken', error.message) };
            if (data.user) {
              this.user = mapSupabaseUser(data.user);
              return { error: null, signedInDirectly: true };
            }
          }
        } catch (nativeErr) {
          const code = (nativeErr as { code?: string })?.code ?? '';
          const msg = nativeErr instanceof Error ? nativeErr.message : String(nativeErr ?? '');
          if (code === 'USER_CANCELLED' || /cancel/i.test(msg)) {
            return { error: this.recordError('signInWithGoogle:cancelled', 'Sign-in was canceled before completion.') };
          }
          // Otherwise fall back to system-browser OAuth below
        }
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: 'com.yosef.gainline://auth/callback',
            skipBrowserRedirect: true,
          },
        });
        if (error) return { error: this.recordError('signInWithGoogle:nativeOAuth', error.message) };
        if (data?.url) await openSystemBrowser(data.url);
        return { error: null };
      }
    } catch {
      // Web path below
    }

    const res = await googleOAuthProvider.signIn({
      email: '',
      password: '',
      redirectTo: callbackUrl(nextPath),
    });
    if (res.error) return { error: this.recordError('signInWithGoogle', res.error) };
    return { error: res.error };
  }

  async sendMagicLink(email: string, nextPath = '/'): Promise<{ error: string | null }> {
    const rl = authRateLimiter.check();
    if (!rl.allowed) return { error: `Too many attempts. Please wait ${rl.retryAfterSec}s.` };
    const supabase = getSupabase();
    if (!supabase) return { error: 'Cloud auth is not configured yet.' };
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: callbackUrl(nextPath) },
    });
    return { error: error ? mapAuthError(error.message) : null };
  }

  async resendVerification(email: string): Promise<{ error: string | null }> {
    const supabase = getSupabase();
    if (!supabase) return { error: 'Cloud auth is not configured yet.' };
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: callbackUrl('/onboarding') },
    });
    return { error: error ? mapAuthError(error.message) : null };
  }

  async sendPasswordReset(email: string, captchaToken?: string): Promise<{ error: string | null }> {
    const rl = authRateLimiter.check();
    if (!rl.allowed) return { error: `Too many attempts. Please wait ${rl.retryAfterSec}s.` };
    const supabase = getSupabase();
    if (!supabase) return { error: 'Cloud auth is not configured yet.' };
    const redirectTo =
      typeof window !== 'undefined'
        ? resolveOAuthCallbackUrl(window.location.origin).replace(/\/auth\/callback$/, '/auth/reset-password')
        : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
      captchaToken,
    });
    return { error: error ? mapAuthError(error.message) : null };
  }

  async reauthenticate(password: string): Promise<{ error: string | null }> {
    const supabase = getSupabase();
    if (!supabase || !this.user?.email) return { error: 'Password re-authentication unavailable.' };
    const { error } = await supabase.auth.signInWithPassword({
      email: this.user.email,
      password,
    });
    return { error: error ? mapAuthError(error.message) : null };
  }

  async updatePassword(newPassword: string): Promise<{ error: string | null }> {
    const supabase = getSupabase();
    if (!supabase) return { error: 'Cloud auth is not configured yet.' };
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return { error: error ? mapAuthError(error.message) : null };
  }

  async updateEmail(newEmail: string): Promise<{ error: string | null }> {
    const supabase = getSupabase();
    if (!supabase) return { error: 'Cloud auth is not configured yet.' };
    const { error } = await supabase.auth.updateUser({ email: newEmail.trim() });
    return { error: error ? mapAuthError(error.message) : null };
  }

  async updateDisplayName(displayName: string): Promise<{ error: string | null }> {
    const supabase = getSupabase();
    const clean = displayName.trim();
    if (!clean) return { error: 'Display name cannot be empty.' };
    if (this.user) this.user = { ...this.user, displayName: clean };
    if (!supabase || !this.user || this.user.isLocalOnly) return { error: null };
    const { error } = await supabase.auth.updateUser({ data: { full_name: clean } });
    const { error: profErr } = await supabase
      .from('profiles')
      .update({ display_name: clean, updated_at: new Date().toISOString() })
      .eq('user_id', this.user.id);
    if (error) return { error: this.recordError('updateDisplayName', error.message) };
    if (profErr && !profErr.message.includes('0 rows')) {
      console.warn('[GainLine Auth] profiles.display_name update note:', profErr.message);
    }
    return { error: null };
  }

  async uploadAvatar(file: File): Promise<{ url: string | null; error: string | null }> {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return { url: null, error: 'Avatar must be JPEG, PNG, or WebP.' };
    }
    if (file.size > 5 * 1024 * 1024) {
      return { url: null, error: 'Avatar image must be under 5 MB.' };
    }
    const supabase = getSupabase();
    if (!supabase || !this.user || this.user.isLocalOnly) {
      return { url: null, error: 'Avatar upload requires cloud sign-in.' };
    }
    // Client-side square crop & resize to 256x256 WebP
    const bitmap = await createImageBitmap(file);
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const minSide = Math.min(bitmap.width, bitmap.height);
    const sx = (bitmap.width - minSide) / 2;
    const sy = (bitmap.height - minSide) / 2;
    ctx.drawImage(bitmap, sx, sy, minSide, minSide, 0, 0, size, size);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/webp', 0.85));
    if (!blob) return { url: null, error: 'Failed to process image.' };

    const path = `${this.user.id}/avatar-${Date.now()}.webp`;
    const { error: upErr } = await supabase.storage.from('avatars').upload(path, blob, {
      contentType: 'image/webp',
      upsert: true,
    });
    if (upErr) return { url: null, error: upErr.message };

    const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
    const avatarUrl = pub.publicUrl;
    await supabase.auth.updateUser({ data: { avatar_url: avatarUrl } });
    await supabase
      .from('profiles')
      .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
      .eq('user_id', this.user.id);
    this.user = { ...this.user, avatarUrl };
    return { url: avatarUrl, error: null };
  }

  async linkGoogle(): Promise<{ error: string | null }> {
    return googleOAuthProvider.linkAccount!({ redirectTo: callbackUrl('/settings') });
  }

  async unlinkIdentity(identityId: string): Promise<{ error: string | null }> {
    const supabase = getSupabase();
    if (!supabase || !this.user) return { error: 'Not signed in.' };
    const { data: idData } = await supabase.auth.getUserIdentities();
    const list = idData?.identities ?? [];
    const check = canUnlinkIdentity(list, identityId);
    if (!check.allowed) return { error: check.reason ?? 'Cannot unlink last identity.' };
    const target = list.find((i) => i.id === identityId);
    if (!target) return { error: 'Identity not found.' };
    const { error } = await supabase.auth.unlinkIdentity(target);
    return { error: error ? mapAuthError(error.message) : null };
  }

  async listMfaFactors(): Promise<Array<{ id: string; friendly_name?: string; status: string }>> {
    const supabase = getSupabase();
    if (!supabase) return [];
    const { data } = await supabase.auth.mfa.listFactors();
    return (data?.totp ?? []).map((f) => ({
      id: f.id,
      friendly_name: f.friendly_name,
      status: f.status,
    }));
  }

  async enrollTotp(): Promise<{
    factorId: string | null;
    qrCode: string | null;
    secret: string | null;
    error: string | null;
  }> {
    const supabase = getSupabase();
    if (!supabase) return { factorId: null, qrCode: null, secret: null, error: 'Cloud auth not configured.' };
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: `${APP_NAME} Authenticator`,
    });
    if (error || !data) {
      return { factorId: null, qrCode: null, secret: null, error: mapAuthError(error?.message) };
    }
    return {
      factorId: data.id,
      qrCode: data.totp.qr_code,
      secret: data.totp.secret,
      error: null,
    };
  }

  async verifyTotp(factorId: string, code: string): Promise<{ error: string | null }> {
    const supabase = getSupabase();
    if (!supabase) return { error: 'Cloud auth not configured.' };
    const { data: ch, error: chErr } = await supabase.auth.mfa.challenge({ factorId });
    if (chErr || !ch) return { error: mapAuthError(chErr?.message) };
    const { error } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: ch.id,
      code: code.trim(),
    });
    if (!error) await this.refreshAal();
    return { error: error ? mapAuthError(error.message) : null };
  }

  async unenrollTotp(factorId: string): Promise<{ error: string | null }> {
    const supabase = getSupabase();
    if (!supabase) return { error: 'Cloud auth not configured.' };
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    if (!error) await this.refreshAal();
    return { error: error ? mapAuthError(error.message) : null };
  }

  async signOut(scope: 'local' | 'others' | 'global' = 'local'): Promise<void> {
    const supabase = getSupabase();
    const prevUserId = this.user?.id;
    if (scope !== 'others' && this.user && !this.user.isLocalOnly) {
      try {
        const { syncWithSupabase } = await import('#lib/db/sync');
        await Promise.race([
          syncWithSupabase(this.user.id),
          new Promise((resolve) => setTimeout(resolve, 2500)),
        ]);
      } catch {
        // Best-effort flush before clearing synced cache
      }
    }
    if (supabase) await supabase.auth.signOut({ scope });
    if (scope !== 'others') {
      await idbClearSyncedCache(prevUserId);
      this.user = null;
      try {
        const { appState } = await import('#lib/state/app.svelte');
        appState.resetSessionState();
        const { liftingState } = await import('#lib/state/lifting.svelte');
        liftingState.resetSessionState();
        const { analyticsState } = await import('#lib/state/analytics.svelte');
        analyticsState.reset();
      } catch {
        // Ignore if states not loaded
      }
    }
  }

  async deleteAccount(): Promise<{ error: string | null }> {
    const supabase = getSupabase();
    if (supabase && this.user && !this.user.isLocalOnly) {
      const { error: fnErr } = await supabase.functions.invoke('delete-account');
      if (fnErr) {
        const { error: rpcErr } = await supabase.rpc('delete_my_account');
        if (rpcErr) return { error: rpcErr.message };
      }
      await supabase.auth.signOut();
    }
    await idbClearAll();
    this.user = null;
    return { error: null };
  }
}

export const authState = new AuthState();
