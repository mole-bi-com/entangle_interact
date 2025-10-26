/**
 * Patient Service
 * API calls for patient-related operations
 */

import { apiGet, apiPut } from './api/client';

const API_BASE_URL = process.env.NEXT_PUBLIC_PATIENT_SERVICE_URL || '';

/**
 * Save video progress to backend
 */
export async function saveVideoProgress(
  patientNumber: string,
  videoProgress: {
    completedVideos: string[];
    lastWatched: string;
    totalCompleted: number;
  }
): Promise<void> {
  const response = await apiPut(`${API_BASE_URL}/patients/${patientNumber}/video-progress`, {
    video_progress: {
      completed_videos: videoProgress.completedVideos,
      last_watched: videoProgress.lastWatched,
      total_completed: videoProgress.totalCompleted,
      updated_at: new Date().toISOString(),
    }
  });

  if (!response.ok) {
    console.error('Failed to save video progress:', response.status);
    // Don't throw error to avoid breaking the user experience
    // But warn the user
    const { useToastStore } = await import('@/stores/toastStore');
    useToastStore.getState().addToast('진행 상황 저장에 실패했습니다. 상담 기록은 유지됩니다.', 'warning');
  }
}

/**
 * Get patient by patient number
 */
export async function getPatientByNumber(patientNumber: string): Promise<any> {
  const response = await apiGet(`${API_BASE_URL}/patients/${patientNumber}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch patient: ${response.status}`);
  }

  return await response.json();
}

/**
 * Get all patients assigned to a doctor
 */
export async function getDoctorPatients(doctorId: string): Promise<any[]> {
  const response = await apiGet(`${API_BASE_URL}/doctors/${doctorId}/patients`);

  if (!response.ok) {
    throw new Error(`Failed to fetch doctor patients: ${response.status}`);
  }

  const data = await response.json();
  return data.patients || [];
}
