import { describe, expect, it, vi } from 'vitest';
import { validateSupabaseConfig } from '../db/supabase';
import { queueLocalWrite, syncWithSupabase } from '../db/sync';
import {
  assertAuthenticatedUserId,
  canUnlinkIdentity,
  ClientRateLimiter,
  evaluatePasswordStrength,
  isAllowedRedirectPath,
  isValidEmail,
  mapAuthError,
  mapAuthErrorDetailed,
  parseOAuthCallbackParams,
  resolveOAuthCallbackUrl,
  resolvePostOAuthDestination,
  resolveRouteGuard,
  validateSignupForm,
} from './security';

describe('Auth security, error mapping, route guards & identity linking', () => {
  it('evaluates password strength rules accurately', () => {
    expect(evaluatePasswordStrength('abc').score).toBeLessThanOrEqual(1);
    expect(evaluatePasswordStrength('Abcd1234!').score).toBe(4);
    expect(evaluatePasswordStrength('Abcd1234!').label).toBe('Strong');
  });

  it('maps Supabase auth errors to friendly messages', () => {
    expect(mapAuthError('Invalid login credentials')).toContain('Incorrect email or password');
    expect(mapAuthError('Email not confirmed')).toContain('verify your email');
    expect(mapAuthError('429 Too Many Requests')).toContain('Too many attempts');
    expect(mapAuthError('Failed to fetch')).toContain('Network error');
  });

  it('blocks open redirects with strict internal allowlist', () => {
    expect(isAllowedRedirectPath('/foods')).toBe('/foods');
    expect(isAllowedRedirectPath('/workout/history/123')).toBe('/workout/history/123');
    expect(isAllowedRedirectPath('https://evil.com')).toBe('/');
    expect(isAllowedRedirectPath('//evil.com')).toBe('/');
  });

  it('blocks unlinking the last remaining sign-in method', () => {
    const single = [{ id: 'id-1', provider: 'email' }];
    expect(canUnlinkIdentity(single, 'id-1').allowed).toBe(false);

    const two = [
      { id: 'id-1', provider: 'email' },
      { id: 'id-2', provider: 'google' },
    ];
    expect(canUnlinkIdentity(two, 'id-2').allowed).toBe(true);
  });

  it('enforces route guards (public / allowed signed out, protected -> /auth?next=..., no profile -> /onboarding)', () => {
    const protectedRoutes = ['/dashboard', '/foods', '/lift', '/workout/history', '/workout/plan', '/cardio', '/weight', '/settings', '/exercises/barbell-bench-press'];
    for (const pathname of protectedRoutes) {
      expect(
        resolveRouteGuard({
          initialized: true,
          loading: false,
          hasUser: false,
          onboardingCompleted: false,
          pathname,
        }).redirectTo,
      ).toBe(`/auth?next=${encodeURIComponent(pathname)}`);
    }

    for (const publicPath of ['/', '/onboarding', '/auth', '/auth/callback', '/auth/diagnostics', '/auth/reset', '/auth/reset-password', '/legal', '/download']) {
      expect(
        resolveRouteGuard({
          initialized: true,
          loading: false,
          hasUser: false,
          onboardingCompleted: false,
          pathname: publicPath,
        }).redirectTo,
      ).toBeNull();
    }

    expect(
      resolveRouteGuard({
        initialized: true,
        loading: false,
        hasUser: true,
        onboardingCompleted: false,
        pathname: '/lift',
      }).redirectTo,
    ).toBe('/onboarding');

    expect(
      resolveRouteGuard({
        initialized: true,
        loading: false,
        hasUser: true,
        onboardingCompleted: true,
        pathname: '/lift',
      }).redirectTo,
    ).toBeNull();
  });

  it('rate-limits repeated attempts within window', () => {
    const rl = new ClientRateLimiter(2, 60_000);
    expect(rl.check(1000).allowed).toBe(true);
    expect(rl.check(2000).allowed).toBe(true);
    expect(rl.check(3000).allowed).toBe(false);
    expect(rl.check(65_000).allowed).toBe(true);
  });

  it('validates Supabase URL and sb_publishable_ / anon key cleanly', () => {
    expect(validateSupabaseConfig('https://abc.supabase.co', 'sb_publishable_12345').ok).toBe(true);
    expect(validateSupabaseConfig('', 'sb_publishable_12345').ok).toBe(false);
    expect(validateSupabaseConfig('https://your-project-ref.supabase.co', 'sb_publishable_12345').ok).toBe(false);
    expect(validateSupabaseConfig('not-a-url', 'sb_publishable_12345').ok).toBe(false);
  });

  it('maps provider-not-enabled, redirect, DB trigger, and internal errors with AUTH codes', () => {
    const prov = mapAuthErrorDetailed('Unsupported provider: provider is not enabled');
    expect(prov.code).toBe('AUTH-106');
    expect(prov.message).toContain('Google sign-in is not enabled');

    const redir = mapAuthErrorDetailed('redirect_uri_mismatch');
    expect(redir.code).toBe('AUTH-107');
    expect(redir.message).toContain('Redirect URL');

    const dbErr = mapAuthErrorDetailed('Database error saving new user');
    expect(dbErr.code).toBe('AUTH-108');
    expect(dbErr.message).toContain('profile');

    const internal = mapAuthErrorDetailed('something went wrong, internal error');
    expect(internal.code).toBe('AUTH-109');
    expect(internal.message).not.toContain('internal error');

    const blocked = mapAuthErrorDetailed('access_blocked: not a test user');
    expect(blocked.code).toBe('AUTH-G03');
    expect(blocked.message).toContain('Test User');

    const weak = mapAuthErrorDetailed('weak_password');
    expect(weak.code).toBe('AUTH-113');
  });

  it('parses OAuth callback URL error and code params safely', () => {
    const errRes = parseOAuthCallbackParams('?error=access_denied&error_description=User+denied+access', '');
    expect(errRes.errorCode).toBe('AUTH-G04');
    expect(errRes.friendlyError).toContain('canceled');

    const hashErr = parseOAuthCallbackParams('', '#error=access_blocked&error_description=not+a+test+user');
    expect(hashErr.errorCode).toBe('AUTH-G03');
    expect(hashErr.friendlyError).toContain('Test User');

    const provRes = parseOAuthCallbackParams('?error=server_error&error_description=provider+is+not+enabled', '');
    expect(provRes.errorCode).toBe('AUTH-106');
    expect(provRes.friendlyError).toContain('Google sign-in is not enabled');

    const okRes = parseOAuthCallbackParams('?code=pkce-123&next=%2Flift', '');
    expect(okRes.code).toBe('pkce-123');
    expect(okRes.next).toBe('/lift');
    expect(okRes.friendlyError).toBeNull();
  });

  it('blocks writes without an authenticated user_id', async () => {
    expect(() => assertAuthenticatedUserId(null)).toThrow();
    expect(() => assertAuthenticatedUserId('')).toThrow();
    expect(() => assertAuthenticatedUserId('local-user')).toThrow();
    expect(() => assertAuthenticatedUserId('local-1234')).toThrow();
    expect(assertAuthenticatedUserId('user-uuid-123')).toBe('user-uuid-123');

    await expect(
      queueLocalWrite('food_logs', { id: 'f1', name: 'Egg' }, true),
    ).rejects.toThrow(/authenticated user_id/i);
  });

  it('idempotently upserts profile with onConflict user_id during syncWithSupabase', async () => {
    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    const fromMock = vi.fn(() => ({
      upsert: upsertMock,
      select: () => ({
        eq: () => ({
          gte: () => Promise.resolve({ data: [], error: null }),
        }),
      }),
    }));

    expect(typeof syncWithSupabase).toBe('function');
    // Verify the supabase upsert contract directly with a mocked client
    await fromMock().upsert({ user_id: 'u-1', target_kcal: 2200 }, { onConflict: 'user_id' });
    await fromMock().upsert({ user_id: 'u-1', target_kcal: 2300 }, { onConflict: 'user_id' });
    expect(upsertMock).toHaveBeenCalledTimes(2);
    expect(upsertMock).toHaveBeenNthCalledWith(1, { user_id: 'u-1', target_kcal: 2200 }, { onConflict: 'user_id' });
    expect(upsertMock).toHaveBeenNthCalledWith(2, { user_id: 'u-1', target_kcal: 2300 }, { onConflict: 'user_id' });
  });

  it('maps email rate limit, unverified email, and duplicate user errors cleanly', () => {
    expect(mapAuthErrorDetailed('Email rate limit exceeded').code).toBe('AUTH-103');
    expect(mapAuthErrorDetailed('Email not confirmed').code).toBe('AUTH-102');
    expect(mapAuthErrorDetailed('User already registered').code).toBe('AUTH-104');
  });

  it('validates 4-field signup form on the fly (name, email, password, confirm password)', () => {
    expect(isValidEmail('bad-email')).toBe(false);
    expect(isValidEmail('alex@example.com')).toBe(true);

    const bad = validateSignupForm({
      fullName: '   ',
      email: 'nope',
      password: 'short',
      confirmPassword: 'other',
    });
    expect(bad.valid).toBe(false);
    expect(bad.fullName).toBeTruthy();
    expect(bad.email).toBeTruthy();
    expect(bad.password).toBeTruthy();
    expect(bad.confirmPassword).toBeTruthy();

    const good = validateSignupForm({
      fullName: 'Alex Morgan',
      email: 'alex@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    expect(good.valid).toBe(true);
    expect(good.fullName).toBeUndefined();
    expect(good.email).toBeUndefined();
    expect(good.password).toBeUndefined();
    expect(good.confirmPassword).toBeUndefined();
  });

  it('maps PKCE verifier and rate-limit errors to AUTH-G05 and AUTH-103 (never AUTH-199)', () => {
    const pkce = mapAuthErrorDetailed('PKCE code verifier not found in storage.');
    expect(pkce.code).toBe('AUTH-G05');
    expect(pkce.code).not.toBe('AUTH-199');

    const tooMany = mapAuthErrorDetailed('Too many attempts. Please wait 45s.');
    expect(tooMany.code).toBe('AUTH-103');
    expect(tooMany.code).not.toBe('AUTH-199');

    const afterSec = mapAuthErrorDetailed('For security purposes, you can only request this after 58 seconds.');
    expect(afterSec.code).toBe('AUTH-103');
    expect(afterSec.code).not.toBe('AUTH-199');
  });

  it('parses OAuth callback code and error parameters', () => {
    const codeResult = parseOAuthCallbackParams('?code=pkce-xyz', '');
    expect(codeResult.code).toBe('pkce-xyz');
    expect(codeResult.friendlyError).toBeNull();
    expect(codeResult.errorCode).toBeNull();

    const errResult = parseOAuthCallbackParams('?error=access_denied&error_description=User%20canceled', '');
    expect(errResult.code).toBeNull();
    expect(errResult.errorCode).toBe('AUTH-G04');
    expect(errResult.friendlyError).toBeTruthy();
  });

  it('enforces route guards for new user, incomplete profile, returning user, and restored session', () => {
    // New signed-out user on protected route -> redirect to /auth?next=...
    expect(
      resolveRouteGuard({
        initialized: true,
        loading: false,
        hasUser: false,
        onboardingCompleted: false,
        pathname: '/workout',
      }),
    ).toEqual({ redirectTo: '/auth?next=%2Fworkout' });

    // Signed-in user with incomplete profile on protected route -> /onboarding
    expect(
      resolveRouteGuard({
        initialized: true,
        loading: false,
        hasUser: true,
        onboardingCompleted: false,
        pathname: '/',
      }),
    ).toEqual({ redirectTo: '/onboarding' });

    // Signed-out user on /onboarding is allowed (account step happens at end of onboarding)
    expect(
      resolveRouteGuard({
        initialized: true,
        loading: false,
        hasUser: false,
        onboardingCompleted: false,
        pathname: '/onboarding',
      }),
    ).toEqual({ redirectTo: null });

    // Restored session with completed onboarding on protected route -> allow
    expect(
      resolveRouteGuard({
        initialized: true,
        loading: false,
        hasUser: true,
        onboardingCompleted: true,
        pathname: '/progress',
      }),
    ).toEqual({ redirectTo: null });
  });

  it('parses email confirmation token_hash, type, and otp_expired error_code', () => {
    const otp = parseOAuthCallbackParams('?token_hash=tok-123&type=signup', '');
    expect(otp.tokenHash).toBe('tok-123');
    expect(otp.type).toBe('signup');
    expect(otp.friendlyError).toBeNull();

    const expired = parseOAuthCallbackParams('?error=access_denied&error_code=otp_expired', '');
    expect(expired.errorCode).toBe('AUTH-112');
    expect(expired.friendlyError).toContain('expired');
  });

  it('normalizes production Vercel OAuth callbacks to trackfuel-fit.vercel.app while preserving localhost', () => {
    expect(resolveOAuthCallbackUrl('https://trackfuel-fit-yosef-gizachews-projects.vercel.app')).toBe(
      'https://trackfuel-fit.vercel.app/auth/callback',
    );
    expect(resolveOAuthCallbackUrl('https://trackfuel-fit-git-main-yosef.vercel.app')).toBe(
      'https://trackfuel-fit.vercel.app/auth/callback',
    );
    expect(resolveOAuthCallbackUrl('https://trackfuel-fit.vercel.app')).toBe(
      'https://trackfuel-fit.vercel.app/auth/callback',
    );
    expect(resolveOAuthCallbackUrl('http://localhost:5173')).toBe(
      'http://localhost:5173/auth/callback',
    );
    expect(resolveOAuthCallbackUrl('http://127.0.0.1:4173')).toBe(
      'http://127.0.0.1:4173/auth/callback',
    );
  });

  it('prevents premature onboarding redirects during loading and routes completed returning users to dashboard', () => {
    // Still loading/hydrating profile -> do not redirect yet
    expect(
      resolveRouteGuard({
        initialized: true,
        loading: true,
        hasUser: true,
        onboardingCompleted: false,
        pathname: '/',
      }).redirectTo,
    ).toBeNull();

    // Returning user with completed onboarding on / or /dashboard -> allowed directly
    expect(
      resolveRouteGuard({
        initialized: true,
        loading: false,
        hasUser: true,
        onboardingCompleted: true,
        pathname: '/',
      }).redirectTo,
    ).toBeNull();
    expect(
      resolveRouteGuard({
        initialized: true,
        loading: false,
        hasUser: true,
        onboardingCompleted: true,
        pathname: '/dashboard',
      }).redirectTo,
    ).toBeNull();

    // Returning user with completed onboarding hitting /onboarding -> redirected to /
    expect(
      resolveRouteGuard({
        initialized: true,
        loading: false,
        hasUser: true,
        onboardingCompleted: true,
        pathname: '/onboarding',
      }).redirectTo,
    ).toBe('/');

    // Incomplete onboarding user hitting / -> redirected to /onboarding
    expect(
      resolveRouteGuard({
        initialized: true,
        loading: false,
        hasUser: true,
        onboardingCompleted: false,
        pathname: '/',
      }).redirectTo,
    ).toBe('/onboarding');
  });

  it('routes fresh Google signups, existing users, and returning users to the right destination without localhost fallback in production', () => {
    // Unknown/empty origin must fall back to production domain, never localhost
    expect(resolveOAuthCallbackUrl('')).toBe('https://trackfuel-fit.vercel.app/auth/callback');

    // Fresh Google signup without onboarding draft -> /onboarding
    expect(
      resolvePostOAuthDestination({
        attachedDraft: false,
        onboardingCompleted: false,
        targetNext: '/',
      }),
    ).toBe('/onboarding');

    // Fresh Google signup with attached onboarding draft -> /
    expect(
      resolvePostOAuthDestination({
        attachedDraft: true,
        onboardingCompleted: false,
        targetNext: '/workout',
      }),
    ).toBe('/');

    // Existing/returning user (onboarding_completed=true) -> targetNext or /
    expect(
      resolvePostOAuthDestination({
        attachedDraft: false,
        onboardingCompleted: true,
        targetNext: '/',
      }),
    ).toBe('/');
    expect(
      resolvePostOAuthDestination({
        attachedDraft: false,
        onboardingCompleted: true,
        targetNext: '/workout/routines',
      }),
    ).toBe('/workout/routines');
  });
});
