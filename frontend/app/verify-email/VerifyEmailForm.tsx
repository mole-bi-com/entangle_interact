'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useToast } from '@/hooks/useToast';
import useAuthStore from '@/stores/authStore';

export default function VerifyEmailForm() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { isAuthenticated, user } = useAuthStore();

  const email = searchParams.get('email') || '';
  const fullName = searchParams.get('fullName') || '';

  const [verificationCode, setVerificationCode] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(1800); // 30 minutes in seconds
  const [resendCooldown, setResendCooldown] = useState(0); // Resend button cooldown
  const [canResend, setCanResend] = useState(true); // Allow resend after 60 seconds

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // 이미 로그인한 사용자는 역할별 기본 페이지로 자동 리다이렉트
  useEffect(() => {
    // 현재 페이지가 verify-email 페이지가 아니면 리다이렉트하지 않음 (무한 루프 방지)
    if (pathname !== '/verify-email') return;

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

  // Redirect if no email provided
  useEffect(() => {
    if (!email || !fullName) {
      toast.error('잘못된 접근입니다.');
      router.push('/signup');
    }
  }, [email, fullName, router, toast]);

  // Countdown timer for verification code expiry
  useEffect(() => {
    if (countdown <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setCountdown(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) {
      setCanResend(true);
      return;
    }

    const timer = setInterval(() => {
      setResendCooldown(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Format countdown time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle input change
  const handleInputChange = (index: number, value: string) => {
    // Only allow numbers
    if (!/^\d*$/.test(value)) return;

    const newCode = [...verificationCode];
    newCode[index] = value.slice(-1); // Only take the last digit
    setVerificationCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle backspace
  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !verificationCode[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Handle paste
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);

    const newCode = [...verificationCode];
    for (let i = 0; i < pastedData.length && i < 6; i++) {
      newCode[i] = pastedData[i];
    }
    setVerificationCode(newCode);

    // Focus the next empty input or the last input
    const nextEmptyIndex = newCode.findIndex(val => !val);
    if (nextEmptyIndex !== -1) {
      inputRefs.current[nextEmptyIndex]?.focus();
    } else {
      inputRefs.current[5]?.focus();
    }
  };

  // Handle verify
  const handleVerify = async () => {
    const code = verificationCode.join('');

    if (code.length !== 6) {
      toast.error('6자리 인증번호를 모두 입력해주세요.');
      return;
    }

    setIsLoading(true);

    try {
      // Get registration data from sessionStorage (including password)
      const registrationDataStr = sessionStorage.getItem('pendingRegistration');
      if (!registrationDataStr) {
        toast.error('회원가입 정보를 찾을 수 없습니다. 다시 시도해주세요.');
        router.push('/signup');
        return;
      }

      const registrationData = JSON.parse(registrationDataStr);

      // Call verify email API with password
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_GATEWAY_URL}/auth/verify-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          code,
          password: registrationData.password, // Send password for Cognito account creation
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '인증에 실패했습니다.');
      }

      // Clear sessionStorage after successful verification
      sessionStorage.removeItem('pendingRegistration');

      // Auto-login with returned tokens
      if (data.accessToken && data.idToken && data.refreshToken && data.user) {
        const { setUser, setTokens } = useAuthStore.getState();

        // Set tokens first (this saves to cookies)
        setTokens(data.accessToken, data.idToken, data.refreshToken);

        // Then set user (this sets isAuthenticated to true)
        setUser(data.user);

        toast.success('이메일 인증이 완료되었습니다! 바로 사용 가능합니다.');

        // Redirect to appropriate dashboard based on role
        if (data.user.role === 'admin') {
          router.push('/admin');
        } else if (data.user.role === 'doctor') {
          router.push('/doctor/dashboard');
        } else {
          router.push('/consultation');
        }
      } else {
        // Fallback if no tokens (shouldn't happen)
        toast.success('이메일 인증이 완료되었습니다!');
        router.push('/login');
      }
    } catch (error: any) {
      toast.error(error.message || '인증에 실패했습니다. 다시 시도해주세요.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle resend
  const handleResend = async () => {
    if (!canResend || isLoading) return;

    setIsLoading(true);
    setCanResend(false);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_GATEWAY_URL}/auth/resend-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, fullName }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '재전송에 실패했습니다.');
      }

      toast.success('인증번호가 재전송되었습니다. 이메일을 확인해주세요.');
      setCountdown(1800); // Reset countdown to 30 minutes
      setResendCooldown(60); // 60 second cooldown before next resend
      setVerificationCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (error: any) {
      toast.error(error.message || '재전송에 실패했습니다.');
      setCanResend(true); // Re-enable on error
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-500 to-cyan-500 bg-clip-text text-transparent mb-2">
            이메일 인증
          </h1>
          <p className="text-gray-600 text-sm sm:text-base">
            <span className="font-semibold">{email}</span>로<br />
            인증번호가 전송되었습니다
          </p>
        </div>

        {/* Verification Code Input */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
            인증번호 6자리를 입력하세요
          </label>
          <div className="flex justify-center gap-2 mb-2">
            {verificationCode.map((digit, index) => (
              <input
                key={index}
                ref={el => { inputRefs.current[index] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleInputChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={index === 0 ? handlePaste : undefined}
                className="w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl font-bold border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
                disabled={isLoading}
              />
            ))}
          </div>

          {/* Timer */}
          <div className="text-center mt-4">
            <p className={`text-sm font-medium ${countdown <= 300 ? 'text-red-500' : 'text-gray-600'}`}>
              {countdown > 0 ? (
                <>⏰ 남은 시간: {formatTime(countdown)}</>
              ) : (
                <>⏰ 인증번호가 만료되었습니다</>
              )}
            </p>
          </div>
        </div>

        {/* Instructions */}
        <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h3 className="text-sm font-semibold text-gray-900 mb-2">안내사항</h3>
          <ul className="text-xs text-gray-700 space-y-1 list-disc pl-4">
            <li>이메일을 확인하여 6자리 인증번호를 입력하세요</li>
            <li>인증번호는 30분간 유효합니다</li>
            <li>스팸 메일함도 확인해주세요</li>
            <li>인증 완료 후 바로 사용 가능합니다 (자동 로그인)</li>
          </ul>
        </div>

        {/* Verify Button */}
        <button
          onClick={handleVerify}
          disabled={isLoading || verificationCode.join('').length !== 6}
          className="w-full py-3 sm:py-4 text-base sm:text-lg font-semibold text-white bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg hover:from-blue-600 hover:to-cyan-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all mb-3"
        >
          {isLoading ? '인증 중...' : '인증하기'}
        </button>

        {/* Resend Button */}
        <button
          onClick={handleResend}
          disabled={!canResend || isLoading}
          className="w-full py-2 sm:py-3 text-sm sm:text-base font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isLoading ? '전송 중...' : canResend ? '📧 인증번호 재전송' : `재전송 (${resendCooldown}초 후)`}
        </button>

        {/* Back to Signup */}
        <div className="mt-6 text-center">
          <Link href="/signup" className="text-sm text-blue-500 hover:text-blue-600 font-medium">
            ← 회원가입으로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}
