import { describe, expect, it } from 'vitest';
import {
  canUnlinkIdentity,
  ClientRateLimiter,
  evaluatePasswordStrength,
  isAllowedRedirectPath,
  mapAuthError,
  resolveRouteGuard,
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

  it('enforces route guards (signed out -> /auth?next=..., public routes allowed, no profile -> /onboarding)', () => {
    const protectedRoutes = ['/', '/foods', '/lift', '/workout/history', '/workout/plan', '/cardio', '/weight', '/settings', '/exercises/barbell-bench-press'];
    for (const pathname of protectedRoutes) {
      expect(
        resolveRouteGuard({
          initialized: true,
          loading: false,
          hasUser: false,
          onboardingCompleted: false,
          pathname,
        }).redirectTo,
      ).toBe(pathname === '/' ? '/auth' : `/auth?next=${encodeURIComponent(pathname)}`);
    }

    for (const publicPath of ['/onboarding', '/auth', '/auth/callback', '/auth/reset-password', '/legal', '/download']) {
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
});
