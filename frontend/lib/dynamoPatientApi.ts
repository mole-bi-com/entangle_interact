/**
 * Patient API Service Layer
 * Interfaces with AWS DynamoDB for patient information management
 *
 * Note: This implementation assumes AWS SDK will be configured in the backend Lambda functions.
 * For frontend usage, these functions should call API Gateway endpoints.
 */

import { PatientRecord, AISummary, DoctorStats, RiskLevel } from '@/types/patient';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_GATEWAY_URL || 'http://localhost:4000';

/**
 * Save patient information entered by doctor
 * Creates a new patient record in DynamoDB
 */
export async function savePatientInfoByDoctor(
  patientData: Omit<PatientRecord, 'created_at' | 'updated_at' | 'created_by_doctor' | 'status'>
): Promise<PatientRecord> {
  try {
    const response = await fetch(`${API_BASE_URL}/patients`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getAuthToken()}`,
      },
      body: JSON.stringify({
        ...patientData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by_doctor: true,
        status: 'registered',
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || '환자 정보 저장 실패');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error saving patient:', error);
    throw new Error(
      error instanceof Error ? error.message : '환자 정보 저장 중 오류가 발생했습니다.'
    );
  }
}

/**
 * Update patient AI summary
 * Saves AI-generated comprehensive assessment to patient record
 */
export async function updatePatientAISummary(
  patientNumber: string,
  aiSummary: AISummary
): Promise<PatientRecord> {
  try {
    const response = await fetch(`${API_BASE_URL}/patients/${patientNumber}/ai-summary`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getAuthToken()}`,
      },
      body: JSON.stringify({
        ai_summary: aiSummary,
        updated_at: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'AI 소견 저장 실패');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error updating AI summary:', error);
    throw new Error(
      error instanceof Error ? error.message : 'AI 소견 저장 중 오류가 발생했습니다.'
    );
  }
}

/**
 * Get all patients assigned to a specific doctor
 * Filtered by assigned_doctor_id, sorted by surgery_date
 */
export async function getDoctorPatients(doctorId: string): Promise<PatientRecord[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/doctors/${doctorId}/patients`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getAuthToken()}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || '환자 목록 조회 실패');
    }

    const data = await response.json();
    return data.patients || [];
  } catch (error) {
    console.error('Error fetching doctor patients:', error);
    throw new Error(
      error instanceof Error ? error.message : '환자 목록 조회 중 오류가 발생했습니다.'
    );
  }
}

/**
 * Get patient record by user ID
 * Links authentication user to patient medical record
 */
export async function getPatientByUserId(userId: string): Promise<PatientRecord> {
  try {
    const response = await fetch(`${API_BASE_URL}/users/${userId}/patient-record`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getAuthToken()}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || '환자 정보를 찾을 수 없습니다');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching patient by user ID:', error);
    throw new Error(
      error instanceof Error ? error.message : '환자 정보 조회 중 오류가 발생했습니다.'
    );
  }
}

/**
 * Calculate doctor dashboard statistics
 * Analyzes patient data to generate dashboard metrics
 */
export function calculateDoctorStats(patients: PatientRecord[]): DoctorStats {
  const today = new Date().toISOString().split('T')[0];

  return {
    totalPatients: patients.length,
    todaySurgeries: patients.filter(p => p.surgery_date === today).length,
    highRiskPatients: patients.filter(p => calculatePatientRisk(p) === 'high').length,
    upcomingSurgeries: patients.filter(p => p.surgery_date >= today).length,
  };
}

/**
 * Calculate patient risk level based on medical conditions
 * Uses diagnosis data and patient demographics
 */
export function calculatePatientRisk(patient: PatientRecord): RiskLevel {
  const diagnosis = patient.diagnosis || { '기본 진단': [], '동반 질환': [], '특이사항': [] };
  const comorbidities = diagnosis['동반 질환']?.length || 0;
  const specialNotes = diagnosis['특이사항'] || [];
  const age = patient.age;

  // High risk criteria
  const hasHighRiskConditions = specialNotes.some((note: string) =>
    note.includes('항응고제') ||
    note.includes('출혈성 질환') ||
    note.includes('심혈관 질환')
  );

  const hasMultipleComorbidities = comorbidities >= 2;
  const hasCriticalComorbidity = diagnosis['동반 질환']?.some((condition: string) =>
    condition === '녹내장' || condition === '당뇨망막병증' || condition === '망막박리'
  );

  if (hasHighRiskConditions || (hasMultipleComorbidities && hasCriticalComorbidity)) {
    return 'high';
  }

  // Medium risk criteria
  if (comorbidities === 1 || age > 75 || hasCriticalComorbidity) {
    return 'medium';
  }

  return 'low';
}

/**
 * Count patients with specific medical condition
 * Helper for generating alerts and statistics
 */
export function countPatientsWithCondition(
  patients: PatientRecord[],
  conditionKeyword: string
): number {
  return patients.filter(patient => {
    const diagnosis = patient.diagnosis || { '기본 진단': [], '동반 질환': [], '특이사항': [] };
    const allConditions = [
      ...(diagnosis['기본 진단'] || []),
      ...(diagnosis['동반 질환'] || []),
      ...(diagnosis['특이사항'] || []),
    ];
    return allConditions.some(condition => condition.includes(conditionKeyword));
  }).length;
}

/**
 * Get authentication token from storage
 * Helper function for API authorization
 */
function getAuthToken(): string {
  // In production, retrieve from authStore or secure storage
  if (typeof window !== 'undefined') {
    return localStorage.getItem('auth_token') || '';
  }
  return '';
}

/**
 * Format surgery date for display
 * Converts ISO date to Korean locale format
 */
export function formatSurgeryDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Get surgery eye label in Korean
 * Converts code to user-friendly label
 */
export function getSurgeryEyeLabel(surgeryEye: string): string {
  const labels: Record<string, string> = {
    '우안': '우안 (오른쪽 눈)',
    '좌안': '좌안 (왼쪽 눈)',
    '양안': '양안 (양쪽 눈)',
  };
  return labels[surgeryEye] || surgeryEye;
}
