export type AuthProviderId = 'email' | 'google';

export interface AuthUser {
  id: string;
  email: string | null;
  providers: AuthProviderId[];
  isLocalOnly: boolean;
}

export interface AuthResult {
  user: AuthUser | null;
  error: string | null;
  needsEmailConfirmation?: boolean;
}

/**
 * Provider-agnostic interface so OAuth providers (e.g. Google sign-in + account linking)
 * can be added later in Phase 8 without refactoring auth consumers.
 */
export interface AuthProvider {
  readonly id: AuthProviderId;
  signIn(credentials?: { email: string; password: string }): Promise<AuthResult>;
  signUp?(credentials: { email: string; password: string }): Promise<AuthResult>;
  linkAccount?(credentials?: { redirectTo?: string }): Promise<{ error: string | null }>;
}
