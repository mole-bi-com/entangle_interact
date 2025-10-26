import Link from 'next/link';
import { RiskBadge } from './RiskBadge';
import { calculatePatientRisk } from '@/lib/patientUtils';
import type { PatientRecord } from '@/types/patient';

interface TodaysSurgeryScheduleProps {
  patients: PatientRecord[];
}

export function TodaysSurgerySchedule({ patients }: TodaysSurgeryScheduleProps) {
  const today = new Date().toISOString().split('T')[0];

  const todaySurgeries = patients
    .filter(p => p.surgery_date === today)
    .sort((a, b) => (a.surgery_time || '').localeCompare(b.surgery_time || ''));

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
      <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
        <span className="text-2xl" aria-hidden="true">📅</span>
        오늘의 수술 일정
      </h2>
      {todaySurgeries.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">오늘 예정된 수술이 없습니다.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {todaySurgeries.map((surgery) => (
            <div
              key={surgery.patient_number}
              className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-4 flex-1">
                <div className="flex-shrink-0">
                  <span className="text-lg font-semibold text-blue-600">
                    {surgery.surgery_time || 'TBA'}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{surgery.patient_name}</p>
                  <p className="text-sm text-gray-600">
                    {surgery.age}세, {surgery.surgery_eye}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <RiskBadge level={calculatePatientRisk(surgery)} size="sm" />
                <Link
                  href={`/doctor/patients/${surgery.patient_number}`}
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors"
                >
                  상세보기
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
