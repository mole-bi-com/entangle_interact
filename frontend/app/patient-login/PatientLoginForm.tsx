'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import useAuthStore from '@/stores/authStore';
import { useToast } from '@/hooks/useToast';

export default function PatientLoginForm() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl');
  const { patientLogin, isLoading, isAuthenticated, user } = useAuthStore();
  const toast = useToast();

  const [formData, setFormData] = useState({
    patientNumber: '',
    birthDate: '' // 8자리 숫자 (YYYYMMDD)
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // 이미 로그인한 사용자는 역할별 기본 페이지로 자동 리다이렉트
  useEffect(() => {
    // 현재 페이지가 patient-login 페이지가 아니면 리다이렉트하지 않음 (무한 루프 방지)
    if (pathname !== '/patient-login') return;

    // persist 제거됨 - isAuthenticated는 쿠키와 항상 동기화됨
    if (isAuthenticated && user) {
      let targetUrl = '/';

      if (user.role === 'admin') {
        targetUrl = '/admin';
      } else if (user.role === 'doctor') {
        targetUrl = '/doctor/dashboard';
      } else if (user.role === 'patient') {
        targetUrl = '/consultation';
      }

      // returnUrl 보안 검증: 내부 URL만 허용 (open redirect 방지)
      let redirectUrl = targetUrl;
      if (returnUrl) {
        const decodedUrl = decodeURIComponent(returnUrl);
        // 상대 경로이거나 현재 도메인으로 시작하는 경우만 허용
        if (decodedUrl.startsWith('/') && !decodedUrl.startsWith('//')) {
          // 역할별 접근 권한 체크
          const isValidForRole = (() => {
            if (user.role === 'admin') {
              return true; // 관리자는 모든 페이지 접근 가능
            }
            if (user.role === 'doctor') {
              // 의사는 의사/관리자 페이지만 접근 가능
              return decodedUrl.startsWith('/doctor') || decodedUrl.startsWith('/admin');
            }
            if (user.role === 'patient') {
              // 환자는 환자 페이지만 접근 가능 (의사/관리자 페이지 차단)
              return !decodedUrl.startsWith('/doctor') && !decodedUrl.startsWith('/admin');
            }
            return false;
          })();

          if (isValidForRole) {
            redirectUrl = decodedUrl;
          }
          // 권한이 없으면 targetUrl(역할별 기본 페이지)로 이동
        }
      }

      router.push(redirectUrl);
    }
  }, [isAuthenticated, user]);
  // CRITICAL FIX: router, pathname, returnUrl 제거 (무한 루프 방지)

  // 페이지 로드 시 스크롤 맨 위로
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // 8자리 생년월일(YYYYMMDD)을 YYYY-MM-DD 형식으로 변환
  const convertBirthDateToFullFormat = (eightDigit: string): string => {
    const yyyy = eightDigit.substring(0, 4);
    const mm = eightDigit.substring(4, 6);
    const dd = eightDigit.substring(6, 8);

    return `${yyyy}-${mm}-${dd}`;
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // 환자번호 검증 (P + 11자리 숫자)
    if (!formData.patientNumber) {
      newErrors.patientNumber = '환자번호를 입력해주세요.';
    } else if (!/^P\d{11}$/.test(formData.patientNumber)) {
      newErrors.patientNumber = '환자번호 형식이 올바르지 않습니다. P + 날짜(8자리) + 순번(3자리) 형식으로 입력하세요. (예: P20251007001)';
    }

    // 생년월일 검증 (8자리 숫자: YYYYMMDD)
    if (!formData.birthDate) {
      newErrors.birthDate = '생년월일을 입력해주세요.';
    } else if (!/^\d{8}$/.test(formData.birthDate)) {
      newErrors.birthDate = '생년월일은 8자리 숫자로 입력해주세요. (예: 19850527)';
    } else {
      // 월과 일의 유효성 검사
      const mm = parseInt(formData.birthDate.substring(4, 6));
      const dd = parseInt(formData.birthDate.substring(6, 8));

      if (mm < 1 || mm > 12) {
        newErrors.birthDate = '올바른 월을 입력해주세요. (01-12)';
      } else if (dd < 1 || dd > 31) {
        newErrors.birthDate = '올바른 일을 입력해주세요. (01-31)';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('입력 정보를 확인해주세요.');
      return;
    }

    setErrors({});

    try {
      // 8자리 생년월일을 YYYY-MM-DD 형식으로 변환
      const fullBirthDate = convertBirthDateToFullFormat(formData.birthDate);

      // authStore의 patientLogin 함수 사용
      await patientLogin(formData.patientNumber, fullBirthDate);

      toast.success('환자 로그인에 성공했습니다!');

      // returnUrl 보안 검증: 내부 URL만 허용 (open redirect 방지)
      let redirectUrl = '/consultation';
      if (returnUrl) {
        const decodedUrl = decodeURIComponent(returnUrl);
        // 상대 경로이거나 현재 도메인으로 시작하는 경우만 허용
        if (decodedUrl.startsWith('/') && !decodedUrl.startsWith('//')) {
          redirectUrl = decodedUrl;
        } else {
          console.warn('Invalid returnUrl detected in patient login, using default:', decodedUrl);
        }
      }

      router.push(redirectUrl);
    } catch (err: any) {
      const errorMessage = err.message || '로그인에 실패했습니다. 환자번호와 생년월일을 확인해주세요.';
      toast.error(errorMessage);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    // 환자번호 자동 포맷팅 (대문자 P 강제)
    if (name === 'patientNumber') {
      const formatted = value.toUpperCase();
      setFormData(prev => ({
        ...prev,
        [name]: formatted
      }));
    } else if (name === 'birthDate') {
      // 생년월일: 숫자만 입력 가능, 최대 8자리
      const numbersOnly = value.replace(/[^0-9]/g, '').slice(0, 8);
      setFormData(prev => ({
        ...prev,
        [name]: numbersOnly
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }

    // 입력 시 해당 필드 에러 제거
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 w-full max-w-md">
        {/* 로고 및 헤더 */}
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-500 to-cyan-500 bg-clip-text text-transparent mb-2">
            Entangle
          </h1>
          <p className="text-gray-600 text-base sm:text-lg">환자 로그인</p>
        </div>

        {/* 로그인 폼 */}
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          {/* 안내 문구 */}
          <p className="text-xs text-gray-500 text-center">
            의사가 등록한 환자번호와 생년월일을 입력하세요
          </p>
          <div>
            <label htmlFor="patientNumber" className="block text-base sm:text-lg font-medium text-gray-700 mb-2">
              환자번호
            </label>
            <input
              type="text"
              id="patientNumber"
              name="patientNumber"
              value={formData.patientNumber}
              onChange={handleInputChange}
              className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-base sm:text-lg border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.patientNumber ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="P12345678901"
              disabled={isLoading}
              maxLength={12}
            />
            {errors.patientNumber && (
              <p className="mt-1 text-sm text-red-600">{errors.patientNumber}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              P + 날짜 8자리 + 순번 3자리 (총 12자, 예: P20251007001)
            </p>
          </div>

          <div>
            <label htmlFor="birthDate" className="block text-base sm:text-lg font-medium text-gray-700 mb-2">
              생년월일
            </label>
            <input
              type="text"
              id="birthDate"
              name="birthDate"
              value={formData.birthDate}
              onChange={handleInputChange}
              className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-base sm:text-lg border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.birthDate ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="19850527"
              disabled={isLoading}
              maxLength={8}
              inputMode="numeric"
            />
            {errors.birthDate && (
              <p className="mt-1 text-sm text-red-600">{errors.birthDate}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">8자리 숫자 입력 (예: 1985년 5월 27일 → 19850527)</p>
          </div>

          {/* 로그인 버튼 */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 sm:py-4 text-base sm:text-lg font-semibold text-white bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg hover:from-blue-600 hover:to-cyan-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isLoading ? '로그인 중...' : '환자 로그인'}
          </button>
        </form>
      </div>
    </div>
  );
}
