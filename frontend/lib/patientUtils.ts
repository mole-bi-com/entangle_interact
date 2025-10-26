import type { PatientRecord, RiskLevel, DoctorStats } from '@/types/patient';

/**
 * Calculate patient risk level based on diagnosis and age
 */
export function calculatePatientRisk(patient: PatientRecord): RiskLevel {
  const diagnosis = patient.diagnosis || {};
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
    condition.includes('녹내장') ||
    condition.includes('당뇨망막병증') ||
    condition.includes('망막박리')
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
 * Calculate doctor dashboard statistics
 */
export function calculateDoctorStats(patients: PatientRecord[]): DoctorStats {
  const today = new Date().toISOString().split('T')[0];
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weekAgoStr = weekAgo.toISOString().split('T')[0];

  return {
    totalPatients: patients.length,
    todaySurgeries: patients.filter(p => p.surgery_date === today).length,
    highRiskPatients: patients.filter(p => calculatePatientRisk(p) === 'high').length,
    upcomingSurgeries: patients.filter(p => p.surgery_date && p.surgery_date >= today).length
  };
}
