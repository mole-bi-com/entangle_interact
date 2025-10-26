/**
 * Auth API Service
 * Handles all authentication-related API calls to AWS backend
 */

import { apiLogger } from '../apiLogger';
import { apiGet, apiPost, apiPut, apiDelete } from './client';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_GATEWAY_URL || '';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  idToken: string;
  refreshToken: string;
  user: {
    userId: string;
    email: string;
    fullName: string;
    phoneNumber?: string;
    role: 'patient' | 'doctor' | 'admin';
    assignedDoctorId?: string;
    patientNumber?: string;
    birthDate?: string;
  };
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  phoneNumber: string;
  role: 'patient' | 'doctor' | 'admin';
  licenseNumber?: string;
  hospital?: string;
  specialty?: string;
}

export interface RegisterResponse {
  user: {
    userId: string;
    email: string;
    fullName: string;
    role: string;
  };
  message: string;
}

/**
 * Login with email and password
 */
export async function login(data: LoginRequest): Promise<LoginResponse> {
  const startTime = Date.now();
  const url = `${API_BASE_URL}/auth/login`;

  try {
    apiLogger.log({
      timestamp: new Date().toISOString(),
      method: 'POST',
      url,
      response: { email: data.email }, // Don't log password
    });

    const response = await apiPost(url, data, true); // skipAuth=true for login

    const duration = Date.now() - startTime;

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Login failed' }));
      apiLogger.log({
        timestamp: new Date().toISOString(),
        method: 'POST',
        url,
        status: response.status,
        duration,
        error: error.message || 'Invalid email or password',
      });
      throw new Error(error.message || 'Invalid email or password');
    }

    const result = await response.json();
    const loginData = result.data || result;

    apiLogger.log({
      timestamp: new Date().toISOString(),
      method: 'POST',
      url,
      status: response.status,
      duration,
      response: {
        user: loginData.user,
        hasTokens: !!(loginData.accessToken && loginData.idToken && loginData.refreshToken),
      },
    });

    return loginData;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    apiLogger.log({
      timestamp: new Date().toISOString(),
      method: 'POST',
      url,
      duration,
      error: error.message,
    });
    throw error;
  }
}

/**
 * Register a new user
 */
export async function register(data: RegisterRequest): Promise<RegisterResponse> {
  const response = await apiPost(`${API_BASE_URL}/auth/register`, data, true); // skipAuth=true for registration

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Registration failed' }));
    throw new Error(error.message || 'Registration failed');
  }

  const result = await response.json();
  // API returns { success: true, data: {...} }, extract data
  return result.data || result;
}

/**
 * Patient login with patient number and birthdate
 */
export async function patientLogin(data: { patientNumber: string; birthdate: string }): Promise<LoginResponse> {
  const response = await apiPost(`${API_BASE_URL}/auth/patient/login`, data, true); // skipAuth=true for patient login

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: '환자 로그인에 실패했습니다' }));
    throw new Error(error.message || '환자번호 또는 생년월일이 올바르지 않습니다');
  }

  const result = await response.json();
  // API returns { success: true, data: {...} }, extract data
  return result.data || result;
}

/**
 * Refresh access token
 */
export async function refreshToken(refreshToken: string): Promise<{ accessToken: string; idToken: string }> {
  const response = await apiPost(`${API_BASE_URL}/auth/refresh`, { refreshToken }, true); // skipAuth=true for token refresh

  if (!response.ok) {
    throw new Error('Token refresh failed');
  }

  return response.json();
}

/**
 * Get user profile
 * Note: Cognito Authorizer requires idToken, not accessToken
 */
export async function getUserProfile(idToken: string) {
  const startTime = Date.now();
  const url = `${API_BASE_URL}/auth/profile`;

  try {
    apiLogger.log({
      timestamp: new Date().toISOString(),
      method: 'GET',
      url,
    });

    const response = await apiGet(url); // Uses auto token management

    const duration = Date.now() - startTime;

    if (!response.ok) {
      const errorText = await response.text();
      apiLogger.log({
        timestamp: new Date().toISOString(),
        method: 'GET',
        url,
        status: response.status,
        duration,
        error: errorText,
      });
      throw new Error(`Failed to get user profile: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    // API returns { success: true, data: {...} }, extract the actual user data
    const data = result.data || result;

    apiLogger.log({
      timestamp: new Date().toISOString(),
      method: 'GET',
      url,
      status: response.status,
      duration,
      response: data,
    });

    return data;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    apiLogger.log({
      timestamp: new Date().toISOString(),
      method: 'GET',
      url,
      duration,
      error: error.message,
    });
    throw error;
  }
}

/**
 * Update user profile
 */
export async function updateUserProfile(accessToken: string, updates: Partial<{
  fullName: string;
  phoneNumber: string;
  hospital: string;
  specialty: string;
}>) {
  const response = await apiPut(`${API_BASE_URL}/auth/profile`, updates);

  if (!response.ok) {
    throw new Error('Failed to update profile');
  }

  return response.json();
}

/**
 * Delete user account (회원 탈퇴)
 */
export async function deleteAccount(accessToken: string): Promise<{ success: boolean; message: string }> {
  const response = await apiDelete(`${API_BASE_URL}/auth/account`);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Account deletion failed' }));
    throw new Error(error.message || 'Failed to delete account');
  }

  const result = await response.json();
  return result.data || result;
}
