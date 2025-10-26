import { calculatePatientRisk } from '@/lib/patientUtils';
import type { PatientRecord } from '@/types/patient';

interface HighRiskAlertsProps {
  patients: PatientRecord[];
}

function countPatientsWithCondition(patients: PatientRecord[], condition: string): number {
  return patients.filter(p => {
    const specialNotes = p.diagnosis['특이사항'] || [];
    const comorbidities = p.diagnosis['동반 질환'] || [];
    return [...specialNotes, ...comorbidities].some(item =>
      item.includes(condition)
    );
  }).length;
}

export function HighRiskAlerts({ patients }: HighRiskAlertsProps) {
  const highRiskPatients = patients.filter(p => calculatePatientRisk(p) === 'high');

  const anticoagulantCount = countPatientsWithCondition(patients, '항응고제');
  const diabeticRetinopathyCount = countPatientsWithCondition(patients, '당뇨망막병증');

  const alerts = [
    {
      icon: '⚠️',
      message: `항응고제 복용 환자 ${anticoagulantCount}명`,
      severity: 'high' as const,
      show: anticoagulantCount > 0
    },
    {
      icon: '📋',
      message: `당뇨망막병증 동반 환자 ${diabeticRetinopathyCount}명`,
      severity: 'medium' as const,
      show: diabeticRetinopathyCount > 0
    },
    {
      icon: '👥',
      message: `고위험군 환자 총 ${highRiskPatients.length}명`,
      severity: 'high' as const,
      show: highRiskPatients.length > 0
    }
  ].filter(alert => alert.show);

  if (alerts.length === 0) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-green-800 mb-2 flex items-center gap-2">
          <span className="text-2xl" aria-hidden="true">✓</span>
          알림
        </h3>
        <p className="text-green-700">현재 주의가 필요한 환자가 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-yellow-800 mb-4 flex items-center gap-2">
        <span className="text-2xl" aria-hidden="true">⚠️</span>
        주의 필요 환자
      </h3>
      <ul className="space-y-3" role="list">
        {alerts.map((alert, index) => (
          <li key={index} className="flex items-start gap-3">
            <span className="text-xl flex-shrink-0" aria-hidden="true">{alert.icon}</span>
            <span className={`flex-1 ${
              alert.severity === 'high' ? 'text-yellow-900 font-medium' : 'text-yellow-800'
            }`}>
              {alert.message}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
