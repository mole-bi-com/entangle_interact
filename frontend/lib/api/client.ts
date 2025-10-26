/**
 * API Client with automatic token refresh
 *
 * This module provides a wrapper around fetch that:
 * - Automatically adds Authorization header
 * - Handles 401 errors by refreshing tokens
 * - Retries failed requests after token refresh
 */

import { useToastStore } from '@/stores/toastStore';
import { getAuthCookie, setAuthCookie } from '@/lib/cookieUtils';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_GATEWAY_URL || '';

/**
 * Make an API call with automatic token management
 *
 * @param url - API endpoint (relative to API_BASE_URL or absolute)
 * @param options - Fetch options
 * @param skipAuth - Skip adding Authorization header (for public endpoints)
 * @returns Response object
 */
export async function apiCall(
  url: string,
  options: RequestInit = {},
  skipAuth: boolean = false
): Promise<Response> {
  // Determine full URL
  const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;

  // Get idToken from cookies (Cognito Authorizer requires idToken)
  const idToken = getAuthCookie('idToken');
  console.log('[API Client] Request to:', fullUrl);
  console.log('[API Client] idToken from cookie:', idToken ? 'Present (length: ' + idToken.length + ')' : 'Missing');

  // Prepare headers
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  // Add Authorization header if token exists and not skipped
  if (idToken && !skipAuth) {
    headers['Authorization'] = `Bearer ${idToken}`;
    console.log('[API Client] Authorization header added');
  } else {
    console.log('[API Client] No Authorization header (skipAuth:', skipAuth, ', hasToken:', !!idToken, ')');
  }

  // Make the initial request
  let response = await fetch(fullUrl, {
    ...options,
    headers,
  });

  // Handle 401 Unauthorized (token expired)
  if (response.status === 401 && !skipAuth) {
    // Try to refresh the token
    const refreshed = await attemptTokenRefresh();

    if (refreshed) {
      // Token refresh successful, retry the original request
      const newIdToken = getAuthCookie('idToken');

      if (newIdToken) {
        headers['Authorization'] = `Bearer ${newIdToken}`;

        // Retry the request with new token
        response = await fetch(fullUrl, {
          ...options,
          headers,
        });
      }
    } else {
      // Token refresh failed, user needs to log in again
      console.error('Token refresh failed, redirecting to login');

      // 사용자에게 알림
      useToastStore.getState().addToast('로그인 세션이 만료되었습니다. 다시 로그인해주세요.', 'error');

      // Redirect to login page (only in browser)
      if (typeof window !== 'undefined') {
        const currentPath = window.location.pathname;
        window.location.href = `/login?returnUrl=${encodeURIComponent(currentPath)}`;
      }
    }
  }

  return response;
}

/**
 * Attempt to refresh the access token using refresh token
 *
 * @returns true if refresh successful, false otherwise
 */
async function attemptTokenRefresh(): Promise<boolean> {
  const refreshToken = getAuthCookie('refreshToken');

  if (!refreshToken) {
    console.error('No refresh token available');
    // 사용자에게 알림 (refresh token 없음)
    useToastStore.getState().addToast('인증 정보가 만료되었습니다. 다시 로그인해주세요.', 'error');
    return false;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      console.error('Token refresh request failed:', response.status);
      useToastStore.getState().addToast('인증 갱신에 실패했습니다. 다시 로그인해주세요.', 'error');
      return false;
    }

    const data = await response.json();

    // Handle response format: { success: true, data: { accessToken, idToken } }
    const tokens = data.data || data;

    // Save new tokens with proper domain/security attributes
    if (tokens.accessToken && tokens.idToken) {
      setAuthCookie('accessToken', tokens.accessToken, 7);
      setAuthCookie('idToken', tokens.idToken, 7);

      return true;
    }

    console.error('[API] Invalid refresh response:', data);
    useToastStore.getState().addToast('인증 갱신 응답이 올바르지 않습니다.', 'error');
    return false;
  } catch (error) {
    console.error('Token refresh error:', error);
    useToastStore.getState().addToast('인증 갱신 중 오류가 발생했습니다.', 'error');
    return false;
  }
}

/**
 * Helper function for GET requests
 */
export async function apiGet(url: string, skipAuth: boolean = false): Promise<Response> {
  return apiCall(url, { method: 'GET' }, skipAuth);
}

/**
 * Helper function for POST requests
 */
export async function apiPost(
  url: string,
  data: any,
  skipAuth: boolean = false
): Promise<Response> {
  return apiCall(
    url,
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
    skipAuth
  );
}

/**
 * Helper function for PUT requests
 */
export async function apiPut(
  url: string,
  data: any,
  skipAuth: boolean = false
): Promise<Response> {
  return apiCall(
    url,
    {
      method: 'PUT',
      body: JSON.stringify(data),
    },
    skipAuth
  );
}

/**
 * Helper function for DELETE requests
 */
export async function apiDelete(url: string, skipAuth: boolean = false): Promise<Response> {
  return apiCall(url, { method: 'DELETE' }, skipAuth);
}
