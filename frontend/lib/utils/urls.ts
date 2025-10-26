/**
 * URL Utility Functions
 * Handles cross-domain URL generation for main domain and app subdomain
 */

/**
 * Get full URL for app pages (authentication required pages)
 * Uses APP_URL in production (app.entanglecare.com)
 *
 * @param path - The path to append to the APP URL (e.g., '/login', '/consultation')
 * @returns Full URL for the app page
 */
export function getAppUrl(path: string): string {
  // If environment variable is set, use it
  if (process.env.NEXT_PUBLIC_APP_URL) {
    const cleanAppUrl = process.env.NEXT_PUBLIC_APP_URL.endsWith('/')
      ? process.env.NEXT_PUBLIC_APP_URL.slice(0, -1)
      : process.env.NEXT_PUBLIC_APP_URL;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${cleanAppUrl}${cleanPath}`;
  }

  // Auto-detect based on current hostname
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;
    const port = window.location.port ? `:${window.location.port}` : '';

    // Production: entanglecare.com → app.entanglecare.com
    if (hostname === 'entanglecare.com' || hostname === 'www.entanglecare.com') {
      const cleanPath = path.startsWith('/') ? path : `/${path}`;
      return `https://app.entanglecare.com${cleanPath}`;
    }

    // Already on app subdomain
    if (hostname === 'app.entanglecare.com') {
      const cleanPath = path.startsWith('/') ? path : `/${path}`;
      return `https://app.entanglecare.com${cleanPath}`;
    }

    // Local development
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${protocol}//${hostname}${port}${cleanPath}`;
  }

  // Fallback for SSR - use production URL if available
  const defaultAppUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const cleanAppUrl = defaultAppUrl.endsWith('/') ? defaultAppUrl.slice(0, -1) : defaultAppUrl;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanAppUrl}${cleanPath}`;
}

/**
 * Get full URL for main domain pages (public pages)
 * Uses MAIN_URL in production (entanglecare.com)
 *
 * @param path - The path to append to the MAIN URL (e.g., '/about', '/faq')
 * @returns Full URL for the main domain page
 */
export function getMainUrl(path: string): string {
  // If environment variable is set, use it
  if (process.env.NEXT_PUBLIC_MAIN_URL) {
    const cleanMainUrl = process.env.NEXT_PUBLIC_MAIN_URL.endsWith('/')
      ? process.env.NEXT_PUBLIC_MAIN_URL.slice(0, -1)
      : process.env.NEXT_PUBLIC_MAIN_URL;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${cleanMainUrl}${cleanPath}`;
  }

  // Auto-detect based on current hostname
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;
    const port = window.location.port ? `:${window.location.port}` : '';

    // Production: app.entanglecare.com → entanglecare.com
    if (hostname === 'app.entanglecare.com') {
      const cleanPath = path.startsWith('/') ? path : `/${path}`;
      return `https://entanglecare.com${cleanPath}`;
    }

    // Already on main domain
    if (hostname === 'entanglecare.com' || hostname === 'www.entanglecare.com') {
      const cleanPath = path.startsWith('/') ? path : `/${path}`;
      return `https://entanglecare.com${cleanPath}`;
    }

    // Local development
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${protocol}//${hostname}${port}${cleanPath}`;
  }

  // Fallback for SSR - use production URL if available
  const defaultMainUrl = process.env.NEXT_PUBLIC_MAIN_URL || 'http://localhost:3000';
  const cleanMainUrl = defaultMainUrl.endsWith('/') ? defaultMainUrl.slice(0, -1) : defaultMainUrl;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanMainUrl}${cleanPath}`;
}

/**
 * Check if we're in local development
 */
export function isLocalhost(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
}

/**
 * Get the current domain type
 */
export function getCurrentDomain(): 'main' | 'app' | 'localhost' {
  if (typeof window === 'undefined') return 'localhost';

  const hostname = window.location.hostname;

  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'localhost';
  }

  if (hostname === 'app.entanglecare.com') {
    return 'app';
  }

  if (hostname === 'entanglecare.com' || hostname === 'www.entanglecare.com') {
    return 'main';
  }

  // Default to localhost for development
  return 'localhost';
}
