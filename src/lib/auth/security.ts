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

export function mapAuthError(rawMessage: string | null | undefined): string {
  const msg = (rawMessage ?? '').trim();
  const low = msg.toLowerCase();
  if (!msg) return 'Authentication failed. Please try again.';
  if (low.includes('invalid login credentials') || low.includes('invalid_credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (low.includes('email not confirmed')) {
    return 'Please verify your email address before signing in. You can resend the verification link below.';
  }
  if (low.includes('rate limit') || low.includes('too many requests') || low.includes('429')) {
    return 'Too many attempts. Please wait a minute before trying again.';
  }
  if (low.includes('user already registered') || low.includes('already exists')) {
    return 'An account with this email already exists. Try signing in or using Continue with Google.';
  }
  if (low.includes('failed to fetch') || low.includes('network')) {
    return 'Network error. Check your internet connection and try again.';
  }
  if (low.includes('same_password') || low.includes('different from the old')) {
    return 'Your new password must be different from your current password.';
  }
  return msg;
}

const ALLOWED_INTERNAL_PREFIXES = [
  '/',
  '/foods',
  '/lift',
  '/workout',
  '/weight',
  '/checkin',
  '/cardio',
  '/dashboard',
  '/exercises',
  '/settings',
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
  const isPublic =
    opts.pathname.startsWith('/auth') ||
    opts.pathname.startsWith('/legal') ||
    opts.pathname.startsWith('/download');
  const isOnboarding = opts.pathname.startsWith('/onboarding');

  if (!opts.hasUser && !isPublic && !isOnboarding) {
    const next = opts.pathname !== '/' ? `?next=${encodeURIComponent(opts.pathname)}` : '';
    return { redirectTo: `/auth${next}` };
  }
  if (opts.hasUser && !opts.onboardingCompleted && !isOnboarding && !isPublic) {
    return { redirectTo: '/onboarding' };
  }
  return { redirectTo: null };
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
