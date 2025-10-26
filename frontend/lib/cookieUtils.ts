/**
 * Cookie Utility Functions
 * Provides secure cookie management with proper domain and security attributes
 */

import Cookies from 'js-cookie';

/**
 * Get the appropriate cookie domain based on the current hostname
 * - For production (*.entanglecare.com): '.entanglecare.com'
 * - For localhost: undefined (browser default)
 */
function getCookieDomain(): string | undefined {
  if (typeof window === 'undefined') return undefined;

  const hostname = window.location.hostname;

  // For production domain, use root domain to work across all subdomains
  if (hostname.endsWith('entanglecare.com')) {
    return '.entanglecare.com';
  }

  // For localhost and other domains, don't set domain (browser default)
  return undefined;
}

/**
 * Check if the current connection is secure (HTTPS)
 */
function isSecure(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.protocol === 'https:';
}

/**
 * Get standard cookie options for auth tokens
 */
function getAuthCookieOptions(expiresInDays: number): Cookies.CookieAttributes {
  const domain = getCookieDomain();
  const secure = isSecure();

  const options: Cookies.CookieAttributes = {
    expires: expiresInDays,
    path: '/',
    sameSite: 'Lax', // or 'Strict' for more security
  };

  // Only set domain if we have one (not undefined)
  if (domain) {
    options.domain = domain;
  }

  // Only set secure flag for HTTPS
  if (secure) {
    options.secure = true;
  }

  return options;
}

/**
 * Set an auth token cookie with proper security attributes
 */
export function setAuthCookie(name: string, value: string, expiresInDays: number = 7): void {
  const options = getAuthCookieOptions(expiresInDays);
  Cookies.set(name, value, options);
}

/**
 * Get an auth token cookie
 */
export function getAuthCookie(name: string): string | undefined {
  return Cookies.get(name);
}

/**
 * Remove an auth token cookie
 */
export function removeAuthCookie(name: string): void {
  const domain = getCookieDomain();

  // Remove with same options as setting
  const options: Cookies.CookieAttributes = {
    path: '/',
  };

  if (domain) {
    options.domain = domain;
  }

  Cookies.remove(name, options);
}

/**
 * Set all auth tokens at once
 */
export function setAuthTokens(accessToken: string, idToken: string, refreshToken: string): void {
  setAuthCookie('accessToken', accessToken, 7);
  setAuthCookie('idToken', idToken, 7);
  setAuthCookie('refreshToken', refreshToken, 30);
}

/**
 * Get all auth tokens at once
 */
export function getAuthTokens(): { accessToken?: string; idToken?: string; refreshToken?: string } {
  return {
    accessToken: getAuthCookie('accessToken'),
    idToken: getAuthCookie('idToken'),
    refreshToken: getAuthCookie('refreshToken'),
  };
}

/**
 * Remove all auth tokens at once
 */
export function clearAuthTokens(): void {
  removeAuthCookie('accessToken');
  removeAuthCookie('idToken');
  removeAuthCookie('refreshToken');
}
