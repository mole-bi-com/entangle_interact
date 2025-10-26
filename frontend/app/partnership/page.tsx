'use client';

import { BuildingOfficeIcon, UserGroupIcon, ChartBarIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

interface PartnerBenefit {
  icon: React.ElementType;
  title: string;
  description: string;
}

const benefits: PartnerBenefit[] = [
  {
    icon: BuildingOfficeIcon,
    title: '병원 디지털 전환',
    description: '최첨단 AI 기술로 병원의 디지털 혁신을 선도하고 환자 만족도를 높입니다.'
  },
  {
    icon: UserGroupIcon,
    title: '환자 관리 효율화',
    description: '24시간 AI 상담으로 의료진의 업무 부담을 줄이고 더 많은 환자를 케어할 수 있습니다.'
  },
  {
    icon: ChartBarIcon,
    title: '수익 증대',
    description: '추가 수익원 창출과 함께 병원 브랜드 가치를 높여드립니다.'
  },
  {
    icon: ShieldCheckIcon,
    title: '안전한 의료 데이터',
    description: 'HIPAA 준수 및 의료 정보 보안 인증으로 안전한 서비스를 제공합니다.'
  }
];

interface PartnerType {
  title: string;
  description: string;
  features: string[];
}

const partnerTypes: PartnerType[] = [
  {
    title: '병원 파트너십',
    description: '안과 전문병원 및 종합병원과의 협력',
    features: [
      'AI 상담 시스템 구축',
      '의료진 전용 대시보드 제공',
      '환자 데이터 연동',
      '맞춤형 AI 아바타 제작',
      '전담 기술 지원'
    ]
  },
  {
    title: '의료 기기 업체',
    description: '안과 검사 장비 및 의료기기 제조사와의 협업',
    features: [
      '검사 결과 AI 분석 연동',
      '장비 데이터 통합',
      '공동 마케팅 기회',
      'API 연동 지원',
      '기술 협력 개발'
    ]
  },
  {
    title: '보험사 제휴',
    description: '건강보험 및 실손보험사와의 파트너십',
    features: [
      '보험 가입자 헬스케어 서비스',
      '의료 상담 비용 지원',
      '건강 관리 프로그램',
      '보험 청구 간소화',
      '리스크 관리 지원'
    ]
  }
];

export default function PartnershipPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            함께 만들어가는 의료 혁신
          </h1>
          <p className="text-xl max-w-3xl mx-auto mb-8 opacity-90">
            Entangle과 파트너가 되어 AI 기반 안과 상담 서비스로
            더 나은 의료 서비스를 제공하세요
          </p>
          <Link
            href="/contact"
            className="inline-block bg-white text-blue-600 px-8 py-3 rounded-lg font-medium hover:bg-gray-100 transition-colors"
          >
            파트너십 문의하기
          </Link>
        </div>
      </div>

      {/* Benefits Section */}
      <div className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            파트너십 혜택
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {benefits.map((benefit, index) => (
              <div key={index} className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
                  <benefit.icon className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {benefit.title}
                </h3>
                <p className="text-gray-600">
                  {benefit.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Partner Types */}
      <div className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            파트너십 프로그램
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {partnerTypes.map((type, index) => (
              <div key={index} className="bg-white rounded-lg shadow-lg p-8">
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  {type.title}
                </h3>
                <p className="text-gray-600 mb-6">
                  {type.description}
                </p>
                <ul className="space-y-2">
                  {type.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-start">
                      <span className="text-blue-600 mr-2">•</span>
                      <span className="text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Success Stories */}
      <div className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            성공 사례
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white rounded-lg shadow-md p-8">
              <blockquote className="text-gray-700 mb-4">
                "Entangle AI 상담 시스템 도입 후 환자 대기 시간이 50% 감소했고,
                의료진의 업무 효율성이 크게 향상되었습니다."
              </blockquote>
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gray-300 rounded-full mr-4"></div>
                <div>
                  <p className="font-semibold text-gray-900">김철수 원장</p>
                  <p className="text-gray-600">서울안과병원</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-md p-8">
              <blockquote className="text-gray-700 mb-4">
                "24시간 AI 상담 서비스로 야간 응급 문의를 효과적으로 처리하고,
                환자 만족도가 95% 이상으로 향상되었습니다."
              </blockquote>
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gray-300 rounded-full mr-4"></div>
                <div>
                  <p className="font-semibold text-gray-900">이영희 실장</p>
                  <p className="text-gray-600">강남종합병원</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Process Section */}
      <div className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            파트너십 진행 과정
          </h2>
          <div className="max-w-4xl mx-auto">
            <div className="space-y-8">
              {[
                { step: '1', title: '상담 신청', description: '파트너십 문의 양식을 작성하여 제출' },
                { step: '2', title: '미팅 진행', description: '담당자와 상세 요구사항 논의' },
                { step: '3', title: '제안서 검토', description: '맞춤형 솔루션 및 조건 제안' },
                { step: '4', title: '계약 체결', description: '파트너십 계약 및 구축 일정 확정' },
                { step: '5', title: '시스템 구축', description: '기술 통합 및 커스터마이징' },
                { step: '6', title: '운영 시작', description: '서비스 런칭 및 지속적 지원' }
              ].map((item, index) => (
                <div key={index} className="flex items-start">
                  <div className="flex-shrink-0 w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    {item.step}
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {item.title}
                    </h3>
                    <p className="text-gray-600">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            지금 파트너가 되어보세요
          </h2>
          <p className="text-lg text-gray-600 mb-8">
            의료 AI 혁신의 선두주자가 되어 함께 성장하는 기회를 잡으세요.
            전문 컨설턴트가 맞춤형 솔루션을 제안해드립니다.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/contact"
              className="inline-block bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-8 py-3 rounded-lg font-medium hover:from-blue-700 hover:to-cyan-700 transition-colors"
            >
              파트너십 신청하기
            </Link>
            <Link
              href="/about"
              className="inline-block bg-white text-blue-600 border-2 border-blue-600 px-8 py-3 rounded-lg font-medium hover:bg-blue-50 transition-colors"
            >
              서비스 자세히 보기
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}