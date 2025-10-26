import React, { useRef } from 'react';
import { Calendar } from 'lucide-react';
import type { DiagnosisData } from '@/types/patient';

interface PatientRegistrationFormProps {
  newPatient: {
    patientNumber: string;
    name: string;
    birthDate: string;
    gender: string;
    age: string;
    primaryDoctor: string;
    surgeryEye: string;
    surgeryDate: string;
    surgeryTime: string;
    phoneNumber: string;
    address: string;
    emergencyContact: string;
    emergencyPhone: string;
    diagnosis: DiagnosisData;
    medicalHistory: string;
    allergies: string;
    medications: string;
  };
  diagnosisCategories: {
    [key: string]: string[];
  };
  onInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onDatePickerChange: (name: string, value: string) => void;
  onDiagnosisChange: (category: keyof DiagnosisData, item: string, checked: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

export function PatientRegistrationForm({
  newPatient,
  diagnosisCategories,
  onInputChange,
  onDatePickerChange,
  onDiagnosisChange,
  onSubmit,
  onCancel
}: PatientRegistrationFormProps) {
  const birthDatePickerRef = useRef<HTMLInputElement>(null);
  const surgeryDatePickerRef = useRef<HTMLInputElement>(null);

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">👨‍⚕️ 환자 정보 등록</h2>
        <p className="text-gray-600 mt-1">새로운 백내장 수술 환자의 정보를 등록합니다.</p>
      </div>

      <form onSubmit={onSubmit}>
        <div className="space-y-8">
          {/* 기본 정보 */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">기본 정보</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="patientNumber" className="block text-sm font-medium text-gray-700 mb-1">
                  환자번호 (자동 생성)
                </label>
                <input
                  type="text"
                  id="patientNumber"
                  name="patientNumber"
                  value={newPatient.patientNumber}
                  readOnly
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-blue-50 text-blue-900 font-mono font-semibold text-lg cursor-not-allowed"
                  placeholder="등록 시 자동 생성됩니다"
                />
                <p className="mt-1 text-xs text-gray-500">시스템이 자동으로 생성합니다 (수정 불가)</p>
              </div>

              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  이름 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={newPatient.name}
                  onChange={onInputChange}
                  placeholder="환자 이름"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label htmlFor="birthDate" className="block text-sm font-medium text-gray-700 mb-1">
                  생년월일 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="birthDate"
                    name="birthDate"
                    value={newPatient.birthDate}
                    onChange={onInputChange}
                    placeholder="연도.월.일 (1990.01.15)"
                    maxLength={10}
                    className="w-full px-4 py-2 pr-10 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => birthDatePickerRef.current?.showPicker()}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded transition-colors"
                    title="캘린더에서 선택"
                  >
                    <Calendar className="w-5 h-5 text-gray-500" />
                  </button>
                  <input
                    ref={birthDatePickerRef}
                    type="date"
                    className="absolute opacity-0 pointer-events-none"
                    tabIndex={-1}
                    onChange={(e) => onDatePickerChange('birthDate', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-1">
                  나이
                </label>
                <input
                  type="number"
                  id="age"
                  name="age"
                  value={newPatient.age}
                  onChange={onInputChange}
                  placeholder="자동 계산됨"
                  readOnly
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  성별 <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="gender"
                      value="남성"
                      checked={newPatient.gender === '남성'}
                      onChange={onInputChange}
                      className="mr-2"
                    />
                    남성
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="gender"
                      value="여성"
                      checked={newPatient.gender === '여성'}
                      onChange={onInputChange}
                      className="mr-2"
                    />
                    여성
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-1">
                  연락처 <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  id="phoneNumber"
                  name="phoneNumber"
                  value={newPatient.phoneNumber}
                  onChange={onInputChange}
                  placeholder="010-1234-5678"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
                  주소
                </label>
                <input
                  type="text"
                  id="address"
                  name="address"
                  value={newPatient.address}
                  onChange={onInputChange}
                  placeholder="환자 주소"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* 응급 연락처 */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">응급 연락처</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="emergencyContact" className="block text-sm font-medium text-gray-700 mb-1">
                  응급연락처 (이름)
                </label>
                <input
                  type="text"
                  id="emergencyContact"
                  name="emergencyContact"
                  value={newPatient.emergencyContact}
                  onChange={onInputChange}
                  placeholder="보호자 이름"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="emergencyPhone" className="block text-sm font-medium text-gray-700 mb-1">
                  응급연락처 (전화번호)
                </label>
                <input
                  type="tel"
                  id="emergencyPhone"
                  name="emergencyPhone"
                  value={newPatient.emergencyPhone}
                  onChange={onInputChange}
                  placeholder="010-1234-5678"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* 수술 정보 */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">수술 정보</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="primaryDoctor" className="block text-sm font-medium text-gray-700 mb-1">
                  주치의 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="primaryDoctor"
                  name="primaryDoctor"
                  value={newPatient.primaryDoctor}
                  onChange={onInputChange}
                  placeholder="담당 의사명"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  수술 부위 <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-3">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="surgeryEye"
                      value="우안"
                      checked={newPatient.surgeryEye === '우안'}
                      onChange={onInputChange}
                      className="mr-2"
                    />
                    우안 (오른쪽)
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="surgeryEye"
                      value="좌안"
                      checked={newPatient.surgeryEye === '좌안'}
                      onChange={onInputChange}
                      className="mr-2"
                    />
                    좌안 (왼쪽)
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="surgeryEye"
                      value="양안"
                      checked={newPatient.surgeryEye === '양안'}
                      onChange={onInputChange}
                      className="mr-2"
                    />
                    양안 (양쪽)
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="surgeryDate" className="block text-sm font-medium text-gray-700 mb-1">
                  수술 날짜
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="surgeryDate"
                    name="surgeryDate"
                    value={newPatient.surgeryDate}
                    onChange={onInputChange}
                    placeholder="연도.월.일 (2025.12.31)"
                    maxLength={10}
                    className="w-full px-4 py-2 pr-10 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => surgeryDatePickerRef.current?.showPicker()}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded transition-colors"
                    title="캘린더에서 선택"
                  >
                    <Calendar className="w-5 h-5 text-gray-500" />
                  </button>
                  <input
                    ref={surgeryDatePickerRef}
                    type="date"
                    className="absolute opacity-0 pointer-events-none"
                    tabIndex={-1}
                    onChange={(e) => onDatePickerChange('surgeryDate', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="surgeryTime" className="block text-sm font-medium text-gray-700 mb-1">
                  수술 시간
                </label>
                <input
                  type="time"
                  id="surgeryTime"
                  name="surgeryTime"
                  value={newPatient.surgeryTime}
                  onChange={onInputChange}
                  className="w-full px-4 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-gray-500">09:00 형식으로 입력</p>
              </div>
            </div>
          </div>

          {/* 의료 정보 */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">의료 정보</h3>
            <div className="space-y-4">
              <div>
                <label htmlFor="medicalHistory" className="block text-sm font-medium text-gray-700 mb-1">
                  과거 병력
                </label>
                <textarea
                  id="medicalHistory"
                  name="medicalHistory"
                  value={newPatient.medicalHistory}
                  onChange={onInputChange}
                  placeholder="과거 병력 및 수술 이력"
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="allergies" className="block text-sm font-medium text-gray-700 mb-1">
                    알레르기
                  </label>
                  <input
                    type="text"
                    id="allergies"
                    name="allergies"
                    value={newPatient.allergies}
                    onChange={onInputChange}
                    placeholder="알레르기 정보"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="medications" className="block text-sm font-medium text-gray-700 mb-1">
                    현재 복용 중인 약물
                  </label>
                  <input
                    type="text"
                    id="medications"
                    name="medications"
                    value={newPatient.medications}
                    onChange={onInputChange}
                    placeholder="복용 중인 약물"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 진단 정보 */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">진단 정보</h3>
            <div className="space-y-6">
              {Object.entries(diagnosisCategories).map(([category, items]) => (
                <div key={category}>
                  <h4 className="text-base font-medium text-gray-800 mb-3">{category}</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {items.map(item => (
                      <label key={item} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={newPatient.diagnosis[category as keyof DiagnosisData]?.includes(item)}
                          onChange={(e) => onDiagnosisChange(category as keyof DiagnosisData, item, e.target.checked)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-gray-700">{item}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 폼 버튼 */}
        <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            취소
          </button>
          <button
            type="submit"
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            환자 등록
          </button>
        </div>
      </form>
    </div>
  );
}
