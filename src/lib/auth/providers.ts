export type AuthProviderId = 'email' | 'google' | 'apple';

export interface AuthIdentitySummary {
  id: string;
  provider: AuthProviderId | string;
  email?: string;
}

export interface AuthUser {
  id: string;
  email: string | null;
  displayName?: string | null;
  avatarUrl?: string | null;
  providers: AuthProviderId[];
  identities?: AuthIdentitySummary[];
  aal?: 'aal1' | 'aal2';
  isLocalOnly: boolean;
}

export interface AuthResult {
  user: AuthUser | null;
  error: string | null;
  needsEmailConfirmation?: boolean;
}

/**
 * Provider-agnostic interface so OAuth providers (Google, Apple) plug in cleanly.
 */
export interface AuthProvider {
  readonly id: AuthProviderId;
  signIn(credentials?: { email: string; password: string; captchaToken?: string; redirectTo?: string }): Promise<AuthResult>;
  signUp?(credentials: { email: string; password: string; displayName?: string; captchaToken?: string; redirectTo?: string }): Promise<AuthResult>;
  linkAccount?(credentials?: { redirectTo?: string }): Promise<{ error: string | null }>;
}
