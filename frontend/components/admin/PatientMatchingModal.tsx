'use client';

import { useState, useEffect } from 'react';
import { X, Search, Users, User, Hospital } from 'lucide-react';
import { useToastStore } from '@/stores/toastStore';

interface MockUser {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  status?: string;
  assignedDoctorId?: string | null;
  hospital?: string;
  specialty?: string;
  assignedPatients?: string[];
  avatarConfig?: any;
}

interface PatientMatchingModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient?: MockUser | null;
}

export default function PatientMatchingModal({ isOpen, onClose, patient }: PatientMatchingModalProps) {
  const { addToast } = useToastStore();
  const [doctors, setDoctors] = useState<MockUser[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isOpen) {
      // TODO: Load active doctors from backend API
      setDoctors([]);

      // Set current assigned doctor if exists
      if (patient?.assignedDoctorId) {
        setSelectedDoctorId(patient.assignedDoctorId);
      } else {
        setSelectedDoctorId(null);
      }
    }
  }, [isOpen, patient]);

  const filteredDoctors = doctors.filter(d => 
    d.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (d.hospital && d.hospital.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (d.specialty && d.specialty.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleAssign = () => {
    if (!patient) return;

    // TODO: Implement with backend API
    addToast('의사 배정 기능은 백엔드 API 연동 후 사용 가능합니다.', 'warning');
    onClose();
  };

  const getCurrentDoctor = () => {
    if (!patient?.assignedDoctorId) return null;
    return doctors.find(d => d.userId === patient.assignedDoctorId);
  };

  if (!isOpen || !patient) return null;

  const currentDoctor = getCurrentDoctor();

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="fixed inset-0 bg-black opacity-30" onClick={onClose}></div>
        <div className="relative bg-white rounded-lg max-w-2xl w-full p-6 max-h-[80vh] overflow-hidden flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              담당 의사 배정
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Patient Info */}
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">환자 정보</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-gray-500">이름:</span> {patient.fullName}
              </div>
              <div>
                <span className="text-gray-500">이메일:</span> {patient.email}
              </div>
              {currentDoctor && (
                <div className="col-span-2 mt-2 p-2 bg-blue-50 rounded">
                  <span className="text-blue-700">현재 담당 의사:</span> {currentDoctor.fullName} ({currentDoctor.hospital})
                </div>
              )}
            </div>
          </div>

          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="의사 이름, 병원, 전문분야로 검색..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Doctor List */}
          <div className="flex-1 overflow-y-auto border border-gray-200 rounded-lg">
            <div className="divide-y divide-gray-200">
              {/* Option to unassign */}
              <label className="flex items-center p-4 hover:bg-gray-50 cursor-pointer">
                <input
                  type="radio"
                  name="doctor"
                  value=""
                  checked={selectedDoctorId === null}
                  onChange={() => setSelectedDoctorId(null)}
                  className="w-4 h-4 text-orange-600 focus:ring-orange-500"
                />
                <div className="ml-3">
                  <div className="text-sm font-medium text-gray-900">담당 의사 없음</div>
                  <div className="text-xs text-gray-500">의사 배정을 해제합니다</div>
                </div>
              </label>

              {/* Doctor options */}
              {filteredDoctors.map((doctor) => (
                <label key={doctor.userId} className="flex items-center p-4 hover:bg-gray-50 cursor-pointer">
                  <input
                    type="radio"
                    name="doctor"
                    value={doctor.userId}
                    checked={selectedDoctorId === doctor.userId}
                    onChange={() => setSelectedDoctorId(doctor.userId)}
                    className="w-4 h-4 text-orange-600 focus:ring-orange-500"
                  />
                  <div className="ml-3 flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{doctor.fullName}</div>
                        <div className="text-xs text-gray-500">
                          {doctor.hospital && (
                            <span className="flex items-center gap-1">
                              <Hospital className="w-3 h-3" />
                              {doctor.hospital}
                            </span>
                          )}
                        </div>
                        {doctor.specialty && (
                          <div className="text-xs text-gray-500 mt-1">
                            전문: {doctor.specialty}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-gray-500">
                          <Users className="w-3 h-3 inline mr-1" />
                          환자 {doctor.assignedPatients?.length || 0}명
                        </div>
                        {doctor.avatarConfig && (
                          <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                            아바타 설정됨
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {filteredDoctors.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              검색 결과가 없습니다.
            </div>
          )}

          {/* Actions */}
          <div className="mt-4 flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              취소
            </button>
            <button
              onClick={handleAssign}
              className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
            >
              배정
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}