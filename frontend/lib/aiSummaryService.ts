/**
 * AI Summary Service
 * Generates patient-friendly medical assessments using AI
 *
 * Note: This service requires integration with an AI API (OpenAI, Anthropic, or AWS Bedrock)
 * Current implementation provides structure - replace callAIService with actual API integration
 */

import { PatientRecord, AISummary } from '@/types/patient';
import { apiPost } from './api/client';

/**
 * Generate comprehensive AI summary for patient
 * Creates patient-friendly medical assessment using backend OpenAI integration
 */
export async function generatePatientAISummary(
  patient: PatientRecord
): Promise<AISummary> {
  try {
    const response = await callBackendAIService(patient.patient_number);
    return response.aiSummary;
  } catch (error) {
    console.error('AI summary generation failed:', error);
    // Notify user
    const { useToastStore } = await import('@/stores/toastStore');
    useToastStore.getState().addToast('AI 종합 소견 생성에 실패했습니다. 기본 정보로 표시됩니다.', 'warning');
    // Return fallback summary on error
    return generateFallbackSummary(patient);
  }
}


/**
 * Call backend AI service to generate summary
 * Backend handles OpenAI integration securely
 */
async function callBackendAIService(patientNumber: string): Promise<any> {
  const API_BASE_URL = process.env.NEXT_PUBLIC_PATIENT_SERVICE_URL || '';

  const response = await apiPost(`${API_BASE_URL}/patients/${patientNumber}/generate-ai-summary`, {});

  if (!response.ok) {
    const error = await response.json();
    console.error('Backend AI service error:', error);
    // Notify user before throwing
    const { useToastStore } = await import('@/stores/toastStore');
    useToastStore.getState().addToast(`AI 서비스 오류: ${response.status}`, 'error');
    throw new Error(`Backend AI failed: ${response.status}`);
  }

  return await response.json();
}


/**
 * Validate AI summary completeness
 * Ensures all required sections are present
 */
export function validateAISummary(summary: AISummary): boolean {
  return !!(
    summary.currentStatus &&
    summary.surgeryNecessity &&
    summary.precautions?.length > 0 &&
    summary.prognosis
  );
}

/**
 * Generate fallback summary for AI service failures
 * Provides basic information when AI is unavailable
 */
export function generateFallbackSummary(patient: PatientRecord): AISummary {
  const diagnosisText = patient.diagnosis?.['기본 진단']?.[0] || '백내장';

  return {
    currentStatus: `${patient.patient_name}님은 ${diagnosisText}으로 진단받으셨습니다. 담당 의사와 자세한 상담을 통해 치료 계획을 수립하시기 바랍니다.`,
    surgeryNecessity: '귀하의 상태에 대한 자세한 수술 필요성은 담당 의사와 직접 상담하시기 바랍니다.',
    precautions: [
      '수술 전후 담당 의사의 지시를 정확히 따르세요.',
      '복용 중인 약물에 대해 의료진에게 알려주세요.',
      '수술 후 정기적인 경과 관찰이 필요합니다.',
    ],
    prognosis: '담당 의사와 상담하여 개인별 예상 경과를 확인하시기 바랍니다.',
    generatedAt: new Date().toISOString(),
  };
}
