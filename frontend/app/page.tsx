'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle, Shield, Eye, Heart, Stethoscope, BookOpen, UserCheck, Activity, Brain, ChevronDown } from 'lucide-react';
import useAuthStore from '@/stores/authStore';
import { getAppUrl } from '@/lib/utils/urls';

export default function LandingPage() {
  const router = useRouter();
  const { isAuthenticated, user, isLoading, checkAuth } = useAuthStore();

  // 초기 인증 체크 (페이지 로드 시)
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // 로그인한 사용자는 역할별 기본 페이지로 자동 리다이렉트 (app 서브도메인으로)
  useEffect(() => {
    // 로딩 중이면 리다이렉트하지 않음
    if (isLoading) {
      return;
    }

    if (isAuthenticated && user) {
      let redirectPath = '/';

      if (user.role === 'admin') {
        redirectPath = '/admin';
      } else if (user.role === 'doctor') {
        redirectPath = '/doctor/dashboard';
      } else if (user.role === 'patient') {
        redirectPath = '/consultation';
      }

      // 프로덕션: app.entanglecare.com으로 리다이렉트
      // 로컬: 같은 localhost에서 리다이렉트
      const appUrl = getAppUrl(redirectPath);

      // 현재 URL과 다른 도메인이면 window.location.href 사용
      // 같은 도메인이면 router.push 사용
      if (typeof window !== 'undefined') {
        const currentOrigin = window.location.origin;
        const targetOrigin = new URL(appUrl).origin;

        if (currentOrigin !== targetOrigin) {
          // 다른 도메인으로 이동 (entanglecare.com → app.entanglecare.com)
          window.location.href = appUrl;
        } else {
          // 같은 도메인 내 이동 (localhost → localhost)
          router.push(redirectPath);
        }
      }
    }
  }, [isAuthenticated, user, isLoading, router]);
  // checkAuth를 첫 번째 useEffect에 포함, 로딩 상태 확인 추가

  const surgeryGuideSteps = [
    {
      step: "1단계",
      title: "정보개요",
      description: "백내장 수술의 기본 정보와 전체적인 과정을 이해합니다",
      icon: <BookOpen className="w-8 h-8 text-blue-500" />,
      duration: "10분"
    },
    {
      step: "2단계",
      title: "수술과정이해",
      description: "실제 수술 과정과 절차를 단계별로 상세히 알아봅니다",
      icon: <Activity className="w-8 h-8 text-blue-500" />,
      duration: "15분"
    },
    {
      step: "3단계",
      title: "인공수정체결정",
      description: "개인에게 맞는 최적의 인공수정체를 선택합니다",
      icon: <Eye className="w-8 h-8 text-blue-500" />,
      duration: "20분"
    },
    {
      step: "4단계",
      title: "수술후관리",
      description: "수술 후 회복 과정과 관리 방법을 학습합니다",
      icon: <Heart className="w-8 h-8 text-blue-500" />,
      duration: "15분"
    },
    {
      step: "5단계",
      title: "합병증이해",
      description: "가능한 합병증과 예방법을 미리 알아봅니다",
      icon: <Shield className="w-8 h-8 text-blue-500" />,
      duration: "10분"
    }
  ];

  const features = [
    {
      icon: <UserCheck className="w-8 h-8 text-blue-500" />,
      title: "환자맞춤형정보",
      description: "개인의 상태와 필요에 맞춘 맞춤형 수술 가이드를 제공합니다"
    },
    {
      icon: <Brain className="w-8 h-8 text-blue-500" />,
      title: "단계별수술안내",
      description: "체계적인 5단계 프로세스로 수술 준비부터 회복까지 안내합니다"
    },
    {
      icon: <Stethoscope className="w-8 h-8 text-blue-500" />,
      title: "전문의료진상담",
      description: "세브란스병원 전문의와의 협력으로 검증된 의료 정보를 제공합니다"
    }
  ];

  const statistics = [
    { number: "세브란스", label: "병원 협력" },
    { number: "5단계", label: "체계적 가이드" },
    { number: "24/7", label: "언제든 이용" },
    { number: "맞춤형", label: "개인별 정보" }
  ];


  return (
    <div className="bg-gradient-to-br from-blue-50 to-cyan-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-24 xl:py-32">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full mb-4 sm:mb-6">
              <Eye className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="text-xs sm:text-sm font-semibold">세브란스병원 협력</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-4 sm:mb-6 px-2">
              OcuGUIDE<br className="sm:hidden" />
              <span className="hidden sm:inline"> </span>백내장 수술 가이드
            </h1>
            <p className="text-base sm:text-lg lg:text-xl xl:text-2xl text-gray-700 mb-6 sm:mb-8 max-w-3xl mx-auto px-4">
              체계적인 5단계 가이드로 백내장 수술을 완벽하게 준비하세요<br className="sm:hidden" />
              <span className="hidden sm:inline"><br /></span>
              세브란스병원과 함께하는 믿을 수 있는 수술 정보
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center px-4">
              <a
                href={getAppUrl('/consultation')}
                className="px-6 sm:px-8 py-3 sm:py-4 text-base sm:text-lg font-semibold text-white bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg hover:from-blue-600 hover:to-cyan-600 transition-all shadow-lg text-center"
              >
                수술 가이드 시작하기
              </a>
              <Link
                href="/about"
                className="px-6 sm:px-8 py-3 sm:py-4 text-base sm:text-lg font-semibold text-blue-600 bg-white border-2 border-blue-500 rounded-lg hover:bg-blue-50 transition-all shadow-lg text-center"
              >
                더 알아보기
              </Link>
            </div>
          </div>
        </div>

        {/* 배경 장식 */}
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-64 h-64 bg-blue-200 rounded-full opacity-20 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -mb-16 -ml-16 w-64 h-64 bg-cyan-200 rounded-full opacity-20 blur-3xl"></div>
      </section>

      {/* Statistics Section */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {statistics.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-blue-600 mb-1 sm:mb-2">{stat.number}</div>
                <div className="text-sm sm:text-base text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5-Step Surgery Guide Section */}
      <section className="py-12 sm:py-16 lg:py-20 bg-gradient-to-b from-white to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12 lg:mb-16">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2 sm:mb-4">
              5단계 백내장 수술 가이드
            </h2>
            <p className="text-base sm:text-lg lg:text-xl text-gray-600 px-4">
              체계적인 준비로 성공적인 수술을 위한 완벽한 로드맵
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6 lg:gap-4">
            {surgeryGuideSteps.map((step, index) => (
              <div key={index} className="relative">
                <div className="bg-white rounded-xl shadow-lg p-4 sm:p-5 lg:p-6 hover:shadow-xl transition-shadow">
                  <div className="flex justify-center mb-3 sm:mb-4">
                    {step.icon}
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-blue-600 mb-2 text-center">{step.step}</div>
                  <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2 text-center">{step.title}</h3>
                  <p className="text-sm sm:text-base text-gray-600 mb-3 text-center">{step.description}</p>
                  <div className="text-xs sm:text-sm text-blue-600 font-semibold text-center">
                    소요시간: {step.duration}
                  </div>
                </div>
                {index < surgeryGuideSteps.length - 1 && (
                  <div className="hidden lg:block absolute top-1/2 right-0 transform translate-x-1/2 -translate-y-1/2">
                    <ChevronDown className="w-6 h-6 text-blue-400 rotate-[-90deg]" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 sm:py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12 lg:mb-16">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2 sm:mb-4">
              OcuGUIDE만의 특별함
            </h2>
            <p className="text-base sm:text-lg lg:text-xl text-gray-600 px-4">
              환자 중심의 맞춤형 수술 가이드 서비스
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center p-4 sm:p-6 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl hover:shadow-xl transition-shadow">
                <div className="flex justify-center mb-3 sm:mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm sm:text-base text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Partnership Section */}
      <section className="py-12 sm:py-16 lg:py-20 bg-gradient-to-r from-blue-50 to-cyan-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-10 lg:gap-12 items-center">
            <div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-4 sm:mb-6">
                세브란스병원과 함께하는 믿을 수 있는 가이드
              </h2>
              <ul className="space-y-4">
                <li className="flex items-start">
                  <CheckCircle className="w-6 h-6 text-green-500 mt-1 mr-3 flex-shrink-0" />
                  <div>
                    <strong className="text-gray-900">의학적 검증</strong>
                    <p className="text-gray-600">세브란스병원 안과 전문의들이 검증한 정확한 의료 정보</p>
                  </div>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-6 h-6 text-green-500 mt-1 mr-3 flex-shrink-0" />
                  <div>
                    <strong className="text-gray-900">최신 수술 기법</strong>
                    <p className="text-gray-600">최신 백내장 수술 기법과 인공수정체 정보 제공</p>
                  </div>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-6 h-6 text-green-500 mt-1 mr-3 flex-shrink-0" />
                  <div>
                    <strong className="text-gray-900">개인 맞춤 정보</strong>
                    <p className="text-gray-600">환자 개인의 상태에 맞는 맞춤형 수술 정보 제공</p>
                  </div>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-6 h-6 text-green-500 mt-1 mr-3 flex-shrink-0" />
                  <div>
                    <strong className="text-gray-900">지속적 업데이트</strong>
                    <p className="text-gray-600">최신 의학 발전 사항을 반영한 지속적인 콘텐츠 업데이트</p>
                  </div>
                </li>
              </ul>
            </div>
            <div className="bg-white rounded-2xl shadow-xl p-8">
              <div className="aspect-video bg-gradient-to-br from-blue-100 to-cyan-100 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <Stethoscope className="w-16 h-16 text-blue-500 mx-auto mb-4" />
                  <p className="text-gray-500 font-semibold">세브란스병원</p>
                  <p className="text-gray-400 text-sm">안과 전문의 협력</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-cyan-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            지금 바로 OcuGUIDE를 시작하세요
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            체계적인 5단계 가이드로 안전하고 성공적인 백내장 수술을 준비하세요
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href={getAppUrl('/consultation')}
              className="inline-block px-8 py-4 text-lg font-semibold text-blue-600 bg-white rounded-lg hover:bg-gray-100 transition-all shadow-lg text-center"
            >
              수술 가이드 시작하기
            </a>
            <Link
              href="/about"
              className="inline-block px-8 py-4 text-lg font-semibold text-white bg-transparent border-2 border-white rounded-lg hover:bg-white hover:text-blue-600 transition-all text-center"
            >
              서비스 자세히 보기
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-2xl font-bold mb-4">Entangle</h3>
              <p className="text-gray-400">
                AI 안과 전문의 상담 서비스
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">서비스</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/about" className="hover:text-white">서비스 소개</Link></li>
                <li><Link href="/pricing" className="hover:text-white">요금 안내</Link></li>
                <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">법적 고지</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/terms" className="hover:text-white">이용약관</Link></li>
                <li><Link href="/privacy" className="hover:text-white">개인정보처리방침</Link></li>
                <li><Link href="/medical" className="hover:text-white">의료 면책조항</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">문의</h4>
              <p className="text-gray-400">
                support@entangle.com<br />
                평일 09:00 - 18:00
              </p>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 Entangle. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}