import { PRODUCTION_WEB_ORIGIN } from '#lib/brand';

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Weak' | 'Fair' | 'Good' | 'Strong';
  rules: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const rules = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };
  let points = 0;
  if (rules.minLength) points += 1;
  if (rules.hasUpper && rules.hasLower) points += 1;
  if (rules.hasNumber) points += 1;
  if (rules.hasSymbol || password.length >= 12) points += 1;

  const score = Math.min(4, points) as 0 | 1 | 2 | 3 | 4;
  const label = score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';
  return { score, label, rules };
}

export interface SignupValidationResult {
  valid: boolean;
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateSignupForm(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): SignupValidationResult {
  const fullName = input.fullName.trim() ? undefined : 'Full name is required.';
  const email = isValidEmail(input.email) ? undefined : 'Enter a valid email address.';
  const strength = evaluatePasswordStrength(input.password);
  const password = strength.rules.minLength ? undefined : 'Password must be at least 8 characters.';
  const confirmPassword =
    input.confirmPassword.length > 0 && input.confirmPassword === input.password
      ? undefined
      : input.confirmPassword.length === 0
        ? 'Please confirm your password.'
        : 'Passwords do not match.';

  return {
    valid: !fullName && !email && !password && !confirmPassword,
    fullName,
    email,
    password,
    confirmPassword,
  };
}

export interface MappedAuthError {
  code: string;
  message: string;
}

export function mapAuthErrorDetailed(rawMessage: string | null | undefined): MappedAuthError {
  const msg = (rawMessage ?? '').trim();
  const low = msg.toLowerCase();
  if (!msg) return { code: 'AUTH-100', message: 'Authentication failed. Please try again.' };
  if (low.includes('invalid login credentials') || low.includes('invalid_credentials')) {
    return {
      code: 'AUTH-101',
      message: 'Incorrect email or password. Please check your credentials and try again.',
    };
  }
  if (low.includes('email not confirmed')) {
    return {
      code: 'AUTH-102',
      message: 'Please verify your email address before signing in. You can resend the verification link below.',
    };
  }
  if (
    low.includes('rate limit') ||
    low.includes('too many requests') ||
    low.includes('too many attempts') ||
    low.includes('only request this after') ||
    low.includes('over_email_send_rate_limit') ||
    low.includes('429')
  ) {
    return {
      code: 'AUTH-103',
      message: 'Too many attempts. Please wait a minute before trying again.',
    };
  }
  if (low.includes('user already registered') || low.includes('already exists')) {
    return {
      code: 'AUTH-104',
      message: 'An account with this email already exists. Try signing in or using Continue with Google.',
    };
  }
  if (low.includes('failed to fetch') || low.includes('network')) {
    return {
      code: 'AUTH-105',
      message: 'Network error. Check your internet connection and try again.',
    };
  }
  if (
    low.includes('provider is not enabled') ||
    low.includes('unsupported provider') ||
    low.includes('unsupported_provider')
  ) {
    return {
      code: 'AUTH-106',
      message: 'Google sign-in is not enabled in Supabase yet. Enable the Google provider in Authentication → Providers.',
    };
  }
  if (low.includes('redirect_uri_mismatch') || low.includes('redirect url') || low.includes('invalid redirect')) {
    return {
      code: 'AUTH-107',
      message: 'Redirect URL mismatch. Add this site URL and /auth/callback to Supabase Redirect URLs.',
    };
  }
  if (low.includes('database error saving new user')) {
    return {
      code: 'AUTH-108',
      message: 'Could not initialize your user profile in the database. Please try again or contact support.',
    };
  }
  if (
    low.includes('something went wrong') ||
    low.includes('internal error') ||
    low.includes('unexpected_failure') ||
    low.includes('500')
  ) {
    return {
      code: 'AUTH-109',
      message: 'The sign-in service encountered a temporary error. Please verify your auth provider setup and try again.',
    };
  }
  if (
    low.includes('code verifier') ||
    low.includes('code_verifier') ||
    low.includes('pkce') ||
    low.includes('invalid_grant')
  ) {
    return {
      code: 'AUTH-G05',
      message: 'Google sign-in session expired or was opened in a different browser. Please try Continue with Google again.',
    };
  }
  if (
    low.includes('access_blocked') ||
    low.includes('test user') ||
    low.includes('org_internal') ||
    low.includes('not been verified')
  ) {
    return {
      code: 'AUTH-G03',
      message: 'Google access is blocked while the OAuth app is in Testing. Add your email as a Test User or publish the app in Google Cloud.',
    };
  }
  if (low.includes('otp_expired') || low.includes('expired')) {
    return {
      code: 'AUTH-112',
      message: 'This verification or reset link has expired. Please request a new one.',
    };
  }
  if (low.includes('access_denied') || low.includes('user denied') || low.includes('canceled') || low.includes('cancelled')) {
    return {
      code: 'AUTH-G04',
      message: 'Sign-in was canceled before completion.',
    };
  }
  if (low.includes('weak_password') || low.includes('password should be at least')) {
    return {
      code: 'AUTH-113',
      message: 'Password is too weak. Use at least 8 characters with uppercase, lowercase, and a number or symbol.',
    };
  }
  if (low.includes('popup') || low.includes('blocked')) {
    return {
      code: 'AUTH-114',
      message: 'Sign-in popup or redirect was blocked by the browser. Allow popups/redirects and try again.',
    };
  }
  if (low.includes('same_password') || low.includes('different from the old')) {
    return {
      code: 'AUTH-111',
      message: 'Your new password must be different from your current password.',
    };
  }
  return { code: 'AUTH-199', message: msg };
}

export function mapAuthError(rawMessage: string | null | undefined): string {
  return mapAuthErrorDetailed(rawMessage).message;
}

export function parseOAuthCallbackParams(
  search: string,
  hash = '',
): {
  code: string | null;
  tokenHash: string | null;
  type: string | null;
  next: string;
  friendlyError: string | null;
  errorCode: string | null;
} {
  const sp = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const hp = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
  const code = sp.get('code') ?? hp.get('code');
  const tokenHash = sp.get('token_hash') ?? hp.get('token_hash');
  const type = sp.get('type') ?? hp.get('type');
  const next = isAllowedRedirectPath(sp.get('next'));
  const rawErr = sp.get('error') ?? hp.get('error');
  const rawErrCode = sp.get('error_code') ?? hp.get('error_code');
  const rawDesc = sp.get('error_description') ?? hp.get('error_description');

  if (rawErr || rawErrCode || rawDesc) {
    const mapped = mapAuthErrorDetailed(`${rawErrCode ?? ''} ${rawErr ?? ''} ${rawDesc ?? ''}`.trim());
    return { code, tokenHash, type, next, friendlyError: mapped.message, errorCode: mapped.code };
  }
  return { code, tokenHash, type, next, friendlyError: null, errorCode: null };
}

export function assertAuthenticatedUserId(userId: string | null | undefined): string {
  const clean = (userId ?? '').trim();
  if (!clean || clean === 'local-user' || clean.startsWith('local-')) {
    throw new Error('Cannot write user data without an authenticated user_id.');
  }
  return clean;
}

const ALLOWED_INTERNAL_PREFIXES = [
  '/',
  '/foods',
  '/lift',
  '/analytics',
  '/workout',
  '/weight',
  '/checkin',
  '/cardio',
  '/dashboard',
  '/exercises',
  '/settings',
  '/feedback',
  '/training',
  '/photo',
  '/onboarding',
  '/download',
];

/**
 * Strict redirect allowlist: accepts only safe relative app routes, blocking open redirects.
 */
export function isAllowedRedirectPath(raw: string | null | undefined): string {
  if (!raw) return '/';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/';
  }
  const pathOnly = trimmed.split('?')[0].split('#')[0];
  if (pathOnly === '/') return trimmed;
  if (ALLOWED_INTERNAL_PREFIXES.some((p) => p !== '/' && (pathOnly === p || pathOnly.startsWith(`${p}/`)))) {
    return trimmed;
  }
  return '/';
}

export function resolveOAuthCallbackUrl(origin: string): string {
  const clean = origin.trim().replace(/\/+$/, '');
  if (!clean) return `${PRODUCTION_WEB_ORIGIN}/auth/callback`;
  try {
    const parsed = new URL(clean);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return `${parsed.origin}/auth/callback`;
    }
    if (parsed.hostname.endsWith('.vercel.app')) {
      return `${PRODUCTION_WEB_ORIGIN}/auth/callback`;
    }
    return `${parsed.origin}/auth/callback`;
  } catch {
    return `${PRODUCTION_WEB_ORIGIN}/auth/callback`;
  }
}

export function canUnlinkIdentity(
  identities: Array<{ id: string; provider: string }>,
  targetIdentityId: string,
): { allowed: boolean; reason?: string } {
  if (identities.length <= 1) {
    return {
      allowed: false,
      reason: 'You cannot unlink your last remaining sign-in method.',
    };
  }
  if (!identities.some((i) => i.id === targetIdentityId)) {
    return { allowed: false, reason: 'Identity not found.' };
  }
  return { allowed: true };
}

export function resolveRouteGuard(opts: {
  initialized: boolean;
  loading: boolean;
  hasUser: boolean;
  onboardingCompleted: boolean;
  pathname: string;
}): { redirectTo: string | null } {
  if (!opts.initialized || opts.loading) return { redirectTo: null };
  const isAuthOrLegalPublic =
    opts.pathname.startsWith('/auth') ||
    opts.pathname.startsWith('/legal') ||
    opts.pathname.startsWith('/download');
  const isLanding = opts.pathname === '/';
  const isOnboarding = opts.pathname.startsWith('/onboarding');

  if (!opts.hasUser && isLanding) {
    return { redirectTo: null };
  }
  if (!opts.hasUser && !isAuthOrLegalPublic && !isOnboarding) {
    return { redirectTo: `/auth?next=${encodeURIComponent(opts.pathname)}` };
  }
  if (opts.hasUser && !opts.onboardingCompleted && !isOnboarding && !isAuthOrLegalPublic) {
    return { redirectTo: '/onboarding' };
  }
  if (opts.hasUser && opts.onboardingCompleted && isOnboarding) {
    return { redirectTo: '/' };
  }
  return { redirectTo: null };
}

export function resolvePostOAuthDestination(opts: {
  attachedDraft: boolean;
  onboardingCompleted: boolean;
  targetNext: string;
}): string {
  if (opts.attachedDraft) return '/';
  if (opts.onboardingCompleted) return isAllowedRedirectPath(opts.targetNext);
  return '/onboarding';
}

export class ClientRateLimiter {
  private timestamps: number[] = [];
  constructor(
    private maxAttempts = 5,
    private windowMs = 60_000,
  ) {}

  check(now = Date.now()): { allowed: boolean; retryAfterSec: number } {
    this.timestamps = this.timestamps.filter((t) => now - t < this.windowMs);
    if (this.timestamps.length >= this.maxAttempts) {
      const oldest = this.timestamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((this.windowMs - (now - oldest)) / 1000));
      return { allowed: false, retryAfterSec };
    }
    this.timestamps.push(now);
    return { allowed: true, retryAfterSec: 0 };
  }
}
