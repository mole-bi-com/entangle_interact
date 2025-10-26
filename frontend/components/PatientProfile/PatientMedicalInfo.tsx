import type { PatientRecord } from '@/types/patient';

interface PatientMedicalInfoProps {
  patient: PatientRecord;
}

export function PatientMedicalInfo({ patient }: PatientMedicalInfoProps) {
  const getSurgeryEyeLabel = (eye: string) => {
    switch (eye) {
      case '우안':
        return '우안 (오른쪽 눈)';
      case '좌안':
        return '좌안 (왼쪽 눈)';
      case '양안':
        return '양안 (양쪽 눈)';
      default:
        return eye;
    }
  };

  return (
    <>
      {/* 수술 정보 */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <span className="text-2xl" aria-hidden="true">🏥</span>
          수술 정보
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              수술 예정일
            </label>
            <p className="text-lg text-gray-900">
              {new Date(patient.surgery_date).toLocaleDateString('ko-KR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                weekday: 'long'
              })}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              수술 부위
            </label>
            <p className="text-lg text-gray-900">
              {getSurgeryEyeLabel(patient.surgery_eye)}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              담당 의사
            </label>
            <p className="text-lg text-gray-900">{patient.primary_doctor}</p>
          </div>
          {patient.surgery_time && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                수술 시간
              </label>
              <p className="text-lg text-gray-900">{patient.surgery_time}</p>
            </div>
          )}
        </div>
      </div>

      {/* 진단 정보 */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <span className="text-2xl" aria-hidden="true">🔬</span>
          진단 정보
        </h2>
        <div className="space-y-6">
          {/* 기본 진단 */}
          {patient.diagnosis['기본 진단'] && patient.diagnosis['기본 진단'].length > 0 && (
            <div>
              <h3 className="font-medium text-gray-700 mb-3">기본 진단</h3>
              <div className="flex flex-wrap gap-2">
                {patient.diagnosis['기본 진단'].map((item: string, index: number) => (
                  <span
                    key={index}
                    className="px-3 py-1.5 rounded-full text-sm font-medium bg-blue-100 text-blue-800 border border-blue-200"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 동반 질환 */}
          {patient.diagnosis['동반 질환'] && patient.diagnosis['동반 질환'].length > 0 && (
            <div>
              <h3 className="font-medium text-gray-700 mb-3">동반 질환</h3>
              <div className="flex flex-wrap gap-2">
                {patient.diagnosis['동반 질환'].map((item: string, index: number) => (
                  <span
                    key={index}
                    className="px-3 py-1.5 rounded-full text-sm font-medium bg-orange-100 text-orange-800 border border-orange-200"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 특이사항 */}
          {patient.diagnosis['특이사항'] && patient.diagnosis['특이사항'].length > 0 && (
            <div>
              <h3 className="font-medium text-gray-700 mb-3">특이사항</h3>
              <div className="flex flex-wrap gap-2">
                {patient.diagnosis['특이사항'].map((item: string, index: number) => (
                  <span
                    key={index}
                    className="px-3 py-1.5 rounded-full text-sm font-medium bg-red-100 text-red-800 border border-red-200"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 과거 병력 */}
          {patient.medical_history && (
            <div className="pt-4 border-t border-gray-200">
              <h3 className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                <span aria-hidden="true">📋</span>
                과거 병력
              </h3>
              <p className="text-gray-700 leading-relaxed">{patient.medical_history}</p>
            </div>
          )}

          {/* 알레르기 */}
          {patient.allergies && (
            <div className="pt-4 border-t border-gray-200">
              <h3 className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                <span aria-hidden="true">⚠️</span>
                알레르기
              </h3>
              <p className="text-gray-700 leading-relaxed">{patient.allergies}</p>
            </div>
          )}

          {/* 복용 중인 약물 */}
          {patient.medications && (
            <div className="pt-4 border-t border-gray-200">
              <h3 className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                <span aria-hidden="true">💊</span>
                복용 중인 약물
              </h3>
              <p className="text-gray-700 leading-relaxed">{patient.medications}</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
