'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import useAuthStore from '@/stores/authStore';
import { useToast } from '@/hooks/useToast';
import { validate, signupDoctorValidationRules, messages } from '@/lib/validation';
import ConfirmModal from '@/components/ConfirmModal';

export default function SignupPage() {
  const router = useRouter();
  const pathname = usePathname();
  const { signup, isLoading, isAuthenticated, user } = useAuthStore();
  const toast = useToast();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    // 의사 전용 필드
    licenseNumber: '',
    hospital: '',
    specialty: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showDuplicateEmailModal, setShowDuplicateEmailModal] = useState(false);
  const [duplicateEmail, setDuplicateEmail] = useState('');

  // 이미 로그인한 사용자는 역할별 기본 페이지로 자동 리다이렉트
  useEffect(() => {
    // 현재 페이지가 signup 페이지가 아니면 리다이렉트하지 않음 (무한 루프 방지)
    if (pathname !== '/signup') return;

    // persist 제거됨 - isAuthenticated는 쿠키와 항상 동기화됨
    if (isAuthenticated && user) {
      if (user.role === 'admin') {
        router.push('/admin');
      } else if (user.role === 'doctor') {
        router.push('/doctor/dashboard');
      } else if (user.role === 'patient') {
        router.push('/consultation');
      }
    }
  }, [isAuthenticated, user]);
  // CRITICAL FIX: router, pathname 제거 (무한 루프 방지)

  // 페이지 로드 시 스크롤 맨 위로
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const validateForm = () => {
    // 의사 계정 검증 규칙
    const validationRules = signupDoctorValidationRules;

    // 기본 검증
    const newErrors = validate(formData, validationRules);

    // 비밀번호 확인 추가 검증
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = messages.passwordConfirm;
    }

    // 이용약관 동의 검증
    if (!agreeTerms) {
      newErrors.terms = messages.terms;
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

    try {
      const signupData = {
        email: formData.email,
        password: formData.password,
        fullName: formData.fullName,
        phoneNumber: formData.phoneNumber,
        role: 'doctor' as const,
        licenseNumber: formData.licenseNumber,
        hospital: formData.hospital,
        specialty: formData.specialty || '안과 전문의'
      };

      // Step 1: Request email verification
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_GATEWAY_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(signupData),
      });

      const data = await response.json();

      if (!response.ok) {
        // Check if email already exists (409 Conflict)
        if (response.status === 409 || data.error?.includes('already exists')) {
          setDuplicateEmail(formData.email);
          setShowDuplicateEmailModal(true);
          return;
        }

        throw new Error(data.error || '회원가입 요청에 실패했습니다.');
      }

      // Store registration data in sessionStorage for verification page
      sessionStorage.setItem('pendingRegistration', JSON.stringify(signupData));

      toast.success('인증번호가 이메일로 전송되었습니다!');

      // Redirect to email verification page
      router.push(`/verify-email?email=${encodeURIComponent(formData.email)}&fullName=${encodeURIComponent(formData.fullName)}`);
    } catch (err: any) {
      const errorMessage = err.message || '회원가입에 실패했습니다. 다시 시도해주세요.';
      toast.error(errorMessage);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // 입력 시 해당 필드 에러 제거
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleGoToForgotPassword = () => {
    router.push(`/forgot-password?email=${encodeURIComponent(duplicateEmail)}`);
  };

  const handleCancelDuplicateEmail = () => {
    setShowDuplicateEmailModal(false);
    toast.error('이미 가입된 이메일입니다. 다른 이메일을 사용해주세요.');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 w-full max-w-2xl">
        {/* 로고 및 헤더 */}
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-500 to-cyan-500 bg-clip-text text-transparent mb-2">
            Entangle
          </h1>
          <p className="text-gray-600 text-base sm:text-lg">의사 회원가입</p>
        </div>

        {/* 회원가입 폼 */}
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
          {/* 기본 정보 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* 이름 */}
            <div>
              <label htmlFor="fullName" className="block text-sm sm:text-base font-medium text-gray-700 mb-1 sm:mb-2">
                이름 *
              </label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleInputChange}
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.fullName ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="홍길동"
                required
                disabled={isLoading}
              />
              {errors.fullName && (
                <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.fullName}</p>
              )}
            </div>

            {/* 휴대폰 번호 */}
            <div>
              <label htmlFor="phoneNumber" className="block text-sm sm:text-base font-medium text-gray-700 mb-1 sm:mb-2">
                휴대폰 번호 *
              </label>
              <input
                type="tel"
                id="phoneNumber"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleInputChange}
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.phoneNumber ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="010-1234-5678"
                required
                disabled={isLoading}
              />
              {errors.phoneNumber && (
                <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.phoneNumber}</p>
              )}
            </div>
          </div>

          {/* 이메일 */}
          <div>
            <label htmlFor="email" className="block text-sm sm:text-base font-medium text-gray-700 mb-1 sm:mb-2">
              이메일 *
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.email ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="example@email.com"
              required
              disabled={isLoading}
            />
            {errors.email && (
              <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.email}</p>
            )}
          </div>

          {/* 의사 전용 필드 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* 의사 면허번호 */}
            <div>
              <label htmlFor="licenseNumber" className="block text-sm sm:text-base font-medium text-gray-700 mb-1 sm:mb-2">
                의사 면허번호 *
              </label>
              <input
                type="text"
                id="licenseNumber"
                name="licenseNumber"
                value={formData.licenseNumber}
                onChange={handleInputChange}
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.licenseNumber ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="12345"
                required
                disabled={isLoading}
              />
              {errors.licenseNumber && (
                <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.licenseNumber}</p>
              )}
            </div>

            {/* 소속 병원 */}
            <div>
              <label htmlFor="hospital" className="block text-sm sm:text-base font-medium text-gray-700 mb-1 sm:mb-2">
                소속 병원 *
              </label>
              <input
                type="text"
                id="hospital"
                name="hospital"
                value={formData.hospital}
                onChange={handleInputChange}
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.hospital ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="서울대학교병원"
                required
                disabled={isLoading}
              />
              {errors.hospital && (
                <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.hospital}</p>
              )}
            </div>
          </div>

          {/* 전문 분야 */}
          <div>
            <label htmlFor="specialty" className="block text-sm sm:text-base font-medium text-gray-700 mb-1 sm:mb-2">
              전문 분야
            </label>
            <input
              type="text"
              id="specialty"
              name="specialty"
              value={formData.specialty}
              onChange={handleInputChange}
              className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="예: 백내장 수술 전문의"
              disabled={isLoading}
            />
          </div>

          {/* 의사 계정 안내 */}
          <div className="mt-5 sm:mt-6 p-4 sm:p-5 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">의사 계정 가입 절차</h3>
            <ul className="text-xs sm:text-sm text-gray-700 space-y-1 list-disc pl-5">
              <li><strong>1단계:</strong> 이메일 인증 (회원가입 즉시)</li>
              <li><strong>2단계:</strong> 즉시 사용 가능 (인증 완료 후 자동 로그인)</li>
              <li>AI 아바타는 관리자가 의사님께 맞춰 개별 설정해드립니다</li>
              <li>문의사항은 support@entanglecare.com으로 연락주세요</li>
            </ul>
          </div>

          {/* 비밀번호 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div>
              <label htmlFor="password" className="block text-sm sm:text-base font-medium text-gray-700 mb-1 sm:mb-2">
                비밀번호 *
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.password ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="8자 이상 (영문자, 숫자 포함)"
                required
                disabled={isLoading}
              />
              {errors.password && (
                <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.password}</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm sm:text-base font-medium text-gray-700 mb-1 sm:mb-2">
                비밀번호 확인 *
              </label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.confirmPassword ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="비밀번호를 다시 입력하세요"
                required
                disabled={isLoading}
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.confirmPassword}</p>
              )}
            </div>
          </div>

          {/* 이용약관 동의 */}
          <div className="flex items-start">
            <input
              type="checkbox"
              id="agreeTerms"
              checked={agreeTerms}
              onChange={(e) => {
                setAgreeTerms(e.target.checked);
                if (errors.terms) {
                  setErrors(prev => {
                    const newErrors = { ...prev };
                    delete newErrors.terms;
                    return newErrors;
                  });
                }
              }}
              className="mt-0.5 sm:mt-1 h-4 w-4 sm:h-5 sm:w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              disabled={isLoading}
            />
            <label htmlFor="agreeTerms" className="ml-2 sm:ml-3 text-sm sm:text-base text-gray-700">
              <Link href="/terms" className="text-blue-500 hover:text-blue-600">이용약관</Link> 및{' '}
              <Link href="/privacy" className="text-blue-500 hover:text-blue-600">개인정보처리방침</Link>에 동의합니다
            </label>
          </div>
          {errors.terms && (
            <p className="text-xs sm:text-sm text-red-600">{errors.terms}</p>
          )}

          {/* 회원가입 버튼 */}
          <button
            type="submit"
            disabled={isLoading || !agreeTerms}
            className="w-full py-3 sm:py-4 text-base sm:text-lg font-semibold text-white bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg hover:from-blue-600 hover:to-cyan-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isLoading ? '가입 중...' : '의사 계정으로 회원가입'}
          </button>
        </form>

        {/* 로그인 링크 */}
        <div className="mt-5 sm:mt-6 text-center">
          <span className="text-gray-600 text-sm sm:text-base">이미 계정이 있으신가요? </span>
          <Link href="/login" className="text-blue-500 hover:text-blue-600 font-semibold text-sm sm:text-base">
            로그인
          </Link>
        </div>

        {/* 환자 안내 */}
        <div className="mt-5 sm:mt-6 p-3 sm:p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <p className="text-xs sm:text-sm text-gray-700 text-center">
            <strong>환자이신가요?</strong> 환자는 회원가입이 불가능합니다.<br/>
            의사가 등록한 환자번호와 생년월일로 <Link href="/patient-login" className="text-blue-500 hover:text-blue-600 font-semibold">환자 로그인</Link>을 이용해주세요.
          </p>
        </div>

      </div>

      {/* 이메일 중복 확인 모달 */}
      <ConfirmModal
        isOpen={showDuplicateEmailModal}
        onClose={handleCancelDuplicateEmail}
        onConfirm={handleGoToForgotPassword}
        title="이미 가입된 이메일입니다"
        message={`${duplicateEmail}은(는) 이미 가입된 이메일입니다.\n\n비밀번호를 잊으셨나요?\n비밀번호 찾기 페이지로 이동하시겠습니까?`}
        confirmText="비밀번호 찾기"
        cancelText="다른 이메일 사용"
        type="warning"
      />
    </div>
  );
}
