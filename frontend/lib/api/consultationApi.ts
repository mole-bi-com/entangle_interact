/**
 * Consultation API Client
 *
 * Provides API methods for managing guided consultation sessions
 */

import { apiGet, apiPost, apiPut } from './client';

const CONSULTATION_SERVICE_URL =
  process.env.NEXT_PUBLIC_CONSULTATION_SERVICE_URL ||
  '';

// ============================================================
// Types
// ============================================================

export interface GuidedSession {
  sessionId: string;
  patientId: string;
  doctorId?: string;
  status: 'in_progress' | 'completed' | 'abandoned';
  currentStepId: string;
  completedSteps: string[];
  videoProgress: Record<string, number>; // { videoId: progress }
  qaHistory: QAItem[];
  completionPercentage: number;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  aiSummary?: {
    overview: string;
    keyFindings: string[];
    recommendations: string[];
  };
}

export interface QAItem {
  question: string;
  answer: string;
  stepId: string;
  timestamp: string;
}

export interface SessionUpdateData {
  currentStepId?: string;
  completedSteps?: string[];
  videoProgress?: Record<string, number>;
  completionPercentage?: number;
}

// ============================================================
// API Functions
// ============================================================

/**
 * Create a new guided consultation session
 */
export async function createGuidedSession(
  patientId: string,
  doctorId?: string,
  token?: string
): Promise<GuidedSession> {
  const url = `${CONSULTATION_SERVICE_URL}/guided-sessions`;

  const response = await apiPost(url, { doctorId });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to create session' }));
    throw new Error(error.error || 'Failed to create guided session');
  }

  const data = await response.json();
  return data.session;
}

/**
 * Get a guided session by ID
 */
export async function getGuidedSession(sessionId: string, token?: string): Promise<GuidedSession> {
  const url = `${CONSULTATION_SERVICE_URL}/guided-sessions/${sessionId}`;

  const response = await apiGet(url);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to get session' }));
    throw new Error(error.error || 'Failed to get guided session');
  }

  const data = await response.json();
  return data.session;
}

/**
 * Update guided session progress
 */
export async function updateGuidedSession(
  sessionId: string,
  updates: SessionUpdateData,
  token?: string
): Promise<void> {
  const url = `${CONSULTATION_SERVICE_URL}/guided-sessions/${sessionId}`;

  const response = await apiPut(url, updates);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to update session' }));
    throw new Error(error.error || 'Failed to update guided session');
  }
}

/**
 * End a guided session
 */
export async function endGuidedSession(
  sessionId: string,
  aiSummary?: any,
  token?: string
): Promise<void> {
  const url = `${CONSULTATION_SERVICE_URL}/guided-sessions/${sessionId}/end`;

  const response = await apiPut(url, { aiSummary });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to end session' }));
    throw new Error(error.error || 'Failed to end guided session');
  }
}

/**
 * Get patient's guided sessions
 */
export async function getPatientGuidedSessions(
  patientId: string,
  token?: string
): Promise<GuidedSession[]> {
  const url = `${CONSULTATION_SERVICE_URL}/patients/${patientId}/guided-sessions`;

  const response = await apiGet(url);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to get sessions' }));
    throw new Error(error.error || 'Failed to get patient guided sessions');
  }

  const data = await response.json();
  return data.sessions || [];
}

/**
 * Get doctor's guided sessions (all assigned patients)
 */
export async function getDoctorGuidedSessions(
  doctorId: string,
  token?: string
): Promise<GuidedSession[]> {
  const url = `${CONSULTATION_SERVICE_URL}/doctors/${doctorId}/guided-sessions`;

  const response = await apiGet(url);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to get sessions' }));
    throw new Error(error.error || 'Failed to get doctor guided sessions');
  }

  const data = await response.json();
  return data.sessions || [];
}

/**
 * Save video progress
 */
export async function saveVideoProgress(
  sessionId: string,
  videoId: string,
  progress: number,
  token?: string
): Promise<void> {
  const url = `${CONSULTATION_SERVICE_URL}/guided-sessions/${sessionId}/video-progress`;

  const response = await apiPut(url, { videoId, progress });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to save video progress' }));
    throw new Error(error.error || 'Failed to save video progress');
  }
}

/**
 * Add Q&A to session
 */
export async function addQAToSession(
  sessionId: string,
  question: string,
  answer: string,
  stepId: string,
  token?: string
): Promise<void> {
  const url = `${CONSULTATION_SERVICE_URL}/guided-sessions/${sessionId}/qa`;

  const response = await apiPost(url, { question, answer, stepId });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to add Q&A' }));
    throw new Error(error.error || 'Failed to add Q&A to session');
  }
}
