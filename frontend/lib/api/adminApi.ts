/**
 * Admin API Service
 * Handles all admin-related API calls to AWS backend
 */

import { apiGet, apiPost, apiPut, apiDelete } from './client';

const ADMIN_API_BASE_URL = process.env.NEXT_PUBLIC_ADMIN_SERVICE_URL || '';

export interface User {
  userId: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  role: 'patient' | 'doctor' | 'admin';
  status: 'active' | 'pending' | 'suspended';
  patientNumber?: string;
  birthDate?: string;
  gender?: 'male' | 'female' | 'other';
  assignedDoctorId?: string;
  assignedPatients?: string[];
  licenseNumber?: string;
  hospital?: string;
  specialty?: string;
  avatarConfig?: {
    avatarId: string;
    avatarName: string;
    voiceId: string;
    voiceEmotion: string;
    specialty: string;
  };
  createdAt?: string;
  lastLogin?: string;
  rejectionReason?: string;
  password?: string;
}

export interface GetAllUsersResponse {
  users: User[];
}

export interface UpdateUserStatusRequest {
  status: 'active' | 'pending' | 'suspended';
}

export interface UpdateDoctorStatusRequest {
  status: 'active' | 'pending' | 'suspended';
  reason?: string;
}

export interface AvatarConfig {
  avatarId: string;
  avatarName: string;
  voiceId: string;
  voiceEmotion: string;
  specialty: string;
}

export interface AssignDoctorRequest {
  patientId: string;
  doctorId: string | null;
}

/**
 * Get all users (optionally filtered by role)
 */
export async function getAllUsers(accessToken: string, role?: string): Promise<User[]> {
  const url = role
    ? `${ADMIN_API_BASE_URL}/admin/users?role=${role}`
    : `${ADMIN_API_BASE_URL}/admin/users`;

  const response = await apiGet(url);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to get users' }));
    throw new Error(error.error || 'Failed to get users');
  }

  const data: GetAllUsersResponse = await response.json();
  return data.users;
}

/**
 * Update user status
 */
export async function updateUserStatus(
  userId: string,
  status: 'active' | 'pending' | 'suspended',
  accessToken: string
): Promise<User> {
  const response = await apiPut(`${ADMIN_API_BASE_URL}/admin/users/${userId}/status`, { status });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to update user status' }));
    throw new Error(error.error || 'Failed to update user status');
  }

  const data = await response.json();
  return data.user;
}

/**
 * Delete user
 */
export async function deleteUser(userId: string, accessToken: string): Promise<void> {
  const response = await apiDelete(`${ADMIN_API_BASE_URL}/admin/users/${userId}`);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to delete user' }));
    throw new Error(error.error || 'Failed to delete user');
  }
}

/**
 * Update doctor status (approve/reject/suspend)
 */
export async function updateDoctorStatus(
  doctorId: string,
  status: 'active' | 'pending' | 'suspended',
  accessToken: string,
  reason?: string
): Promise<User> {
  const response = await apiPut(`${ADMIN_API_BASE_URL}/admin/doctors/${doctorId}/status`, { status, reason });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to update doctor status' }));
    throw new Error(error.error || 'Failed to update doctor status');
  }

  const data = await response.json();
  return data.doctor;
}

/**
 * Assign avatar to doctor
 */
export async function assignAvatar(
  doctorId: string,
  avatarConfig: AvatarConfig,
  accessToken: string
): Promise<User> {
  const response = await apiPut(`${ADMIN_API_BASE_URL}/admin/doctors/${doctorId}/avatar`, avatarConfig);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to assign avatar' }));
    throw new Error(error.error || 'Failed to assign avatar');
  }

  const data = await response.json();
  return data.doctor;
}

/**
 * Assign doctor to patient
 */
export async function assignDoctorToPatient(
  patientId: string,
  doctorId: string | null,
  accessToken: string
): Promise<void> {
  const response = await apiPost(`${ADMIN_API_BASE_URL}/admin/patient-doctor-matching`, { patientId, doctorId });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to assign doctor' }));
    throw new Error(error.error || 'Failed to assign doctor');
  }
}
