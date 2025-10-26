'use client';

import { CheckIcon } from '@heroicons/react/24/solid';
import Link from 'next/link';

interface PricingTier {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  highlighted?: boolean;
  buttonText: string;
  buttonLink: string;
}

const pricingTiers: PricingTier[] = [
  {
    name: '무료 체험',
    price: '0',
    period: '원',
    description: 'AI 상담 서비스를 체험해보세요',
    features: [
      '월 3회 AI 상담',
      '기본 건강 정보 제공',
      '상담 기록 30일 보관',
      '이메일 지원'
    ],
    buttonText: '무료로 시작하기',
    buttonLink: '/signup'
  },
  {
    name: '스탠다드',
    price: '29,900',
    period: '원/월',
    description: '개인 사용자를 위한 플랜',
    features: [
      '무제한 AI 상담',
      '상담 기록 영구 보관',
      '우선 응답 처리',
      '음성 및 텍스트 상담',
      '상담 내역 PDF 다운로드',
      '24시간 고객 지원'
    ],
    highlighted: true,
    buttonText: '시작하기',
    buttonLink: '/signup'
  },
  {
    name: '프리미엄',
    price: '59,900',
    period: '원/월',
    description: '전문 의료진 연결 서비스 포함',
    features: [
      '스탠다드의 모든 기능',
      '월 2회 전문의 화상 상담',
      '검사 결과 분석 서비스',
      '맞춤형 건강 리포트',
      '가족 계정 3개 추가',
      '전담 케어 매니저',
      'VIP 고객 지원'
    ],
    buttonText: '프리미엄 시작하기',
    buttonLink: '/signup'
  }
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            합리적인 요금제
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            전문적인 안과 AI 상담 서비스를 부담 없는 가격으로 이용하세요.
            언제든지 요금제를 변경하거나 취소할 수 있습니다.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {pricingTiers.map((tier, index) => (
            <div
              key={index}
              className={`relative bg-white rounded-2xl shadow-lg overflow-hidden ${
                tier.highlighted
                  ? 'ring-2 ring-blue-600 transform scale-105'
                  : ''
              }`}
            >
              {tier.highlighted && (
                <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-center py-1 text-sm font-medium">
                  가장 인기 있는 플랜
                </div>
              )}
              <div className={`p-8 ${tier.highlighted ? 'pt-12' : ''}`}>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {tier.name}
                </h3>
                <p className="text-gray-600 mb-6">{tier.description}</p>
                <div className="mb-6">
                  <span className="text-4xl font-bold text-gray-900">
                    ₩{tier.price}
                  </span>
                  <span className="text-gray-600 ml-2">{tier.period}</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {tier.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-start">
                      <CheckIcon className="h-5 w-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
                      <span className="text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={tier.buttonLink}
                  className={`block w-full text-center py-3 px-6 rounded-lg font-medium transition-colors ${
                    tier.highlighted
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white hover:from-blue-700 hover:to-cyan-700'
                      : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                  }`}
                >
                  {tier.buttonText}
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Enterprise Section */}
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-8 md:p-12 text-white text-center">
          <h2 className="text-3xl font-bold mb-4">병원 및 기업 고객</h2>
          <p className="text-lg mb-8 max-w-2xl mx-auto opacity-90">
            대규모 조직을 위한 맞춤형 솔루션을 제공합니다.
            무제한 사용자, 전용 서버, API 연동 등 특별한 요구사항을 충족시켜드립니다.
          </p>
          <Link
            href="/contact"
            className="inline-block bg-white text-blue-600 px-8 py-3 rounded-lg font-medium hover:bg-gray-100 transition-colors"
          >
            영업팀 문의하기
          </Link>
        </div>

        {/* FAQ Section */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">
            요금제 관련 자주 묻는 질문
          </h2>
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                언제든지 요금제를 변경할 수 있나요?
              </h3>
              <p className="text-gray-600">
                네, 언제든지 요금제를 업그레이드하거나 다운그레이드할 수 있습니다.
                변경사항은 다음 결제일부터 적용됩니다.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                환불 정책은 어떻게 되나요?
              </h3>
              <p className="text-gray-600">
                첫 구매 후 7일 이내에는 전액 환불이 가능합니다.
                이후에는 사용하지 않은 기간에 대해 일할 계산하여 환불해드립니다.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                결제 방법은 무엇을 지원하나요?
              </h3>
              <p className="text-gray-600">
                신용카드, 체크카드, 카카오페이, 네이버페이, 토스페이 등
                다양한 결제 수단을 지원합니다.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                무료 체험 후 자동으로 결제되나요?
              </h3>
              <p className="text-gray-600">
                아니요, 무료 체험은 별도의 결제 정보 없이 이용 가능하며,
                유료 플랜 전환은 직접 선택하셔야 합니다.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 text-center">
          <p className="text-gray-600 mb-4">
            어떤 플랜이 적합한지 잘 모르시겠나요?
          </p>
          <Link
            href="/faq"
            className="text-blue-600 font-medium hover:text-blue-700"
          >
            자주 묻는 질문 보기 →
          </Link>
        </div>
      </div>
    </div>
  );
}