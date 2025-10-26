'use client';

import { ExclamationTriangleIcon, ShieldCheckIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

export default function MedicalDisclaimerPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-red-100 rounded-full mb-4">
            <ExclamationTriangleIcon className="h-10 w-10 text-red-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            의료 정보 안내 및 주의사항
          </h1>
          <p className="text-lg text-gray-600">
            Entangle 서비스 이용 전 반드시 숙지해주시기 바랍니다
          </p>
        </div>

        {/* Important Notice */}
        <div className="bg-red-50 border-l-4 border-red-600 p-6 rounded-lg mb-8">
          <div className="flex items-start">
            <ExclamationTriangleIcon className="h-6 w-6 text-red-600 mt-1 mr-3 flex-shrink-0" />
            <div>
              <h2 className="text-lg font-semibold text-red-900 mb-2">
                중요 안내사항
              </h2>
              <p className="text-red-800">
                본 서비스는 의료 정보 제공을 목적으로 하며, 실제 의료 행위를 대체할 수 없습니다.
                정확한 진단과 치료를 위해서는 반드시 의료기관을 방문하여 전문의의 진료를 받으시기 바랍니다.
              </p>
            </div>
          </div>
        </div>

        {/* Service Scope */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <div className="flex items-center mb-4">
            <InformationCircleIcon className="h-6 w-6 text-blue-600 mr-2" />
            <h2 className="text-2xl font-bold text-gray-900">서비스 범위</h2>
          </div>
          <div className="space-y-4 text-gray-700">
            <p>
              <strong>1. AI 상담 서비스</strong><br />
              • 일반적인 안과 질환 정보 제공<br />
              • 백내장 수술 관련 일반 정보 안내<br />
              • 증상에 대한 기초적인 설명<br />
              • 의료기관 방문 필요성 안내
            </p>
            <p>
              <strong>2. 제공되지 않는 서비스</strong><br />
              • 개인별 정확한 진단<br />
              • 처방전 발급<br />
              • 수술 여부 결정<br />
              • 응급 의료 처치 지도
            </p>
            <p>
              <strong>3. 정보의 한계</strong><br />
              • AI가 제공하는 정보는 일반적인 의학 지식에 기반합니다<br />
              • 개인의 특수한 상황이나 병력을 완전히 고려하지 못할 수 있습니다<br />
              • 최신 의학 연구 결과가 즉시 반영되지 않을 수 있습니다
            </p>
          </div>
        </div>

        {/* Emergency Notice */}
        <div className="bg-yellow-50 border-l-4 border-yellow-600 p-6 rounded-lg mb-8">
          <div className="flex items-start">
            <ExclamationTriangleIcon className="h-6 w-6 text-yellow-600 mt-1 mr-3 flex-shrink-0" />
            <div>
              <h2 className="text-lg font-semibold text-yellow-900 mb-2">
                응급 상황 대처 방법
              </h2>
              <div className="text-yellow-800 space-y-2">
                <p>다음과 같은 증상이 있을 경우 즉시 119에 연락하거나 응급실을 방문하세요:</p>
                <ul className="list-disc list-inside ml-4">
                  <li>갑작스러운 시력 상실</li>
                  <li>심한 눈 통증과 함께 나타나는 구토</li>
                  <li>눈 외상 (물리적 충격, 화학물질 노출 등)</li>
                  <li>번쩍이는 빛이나 검은 점이 갑자기 많이 보이는 경우</li>
                  <li>시야의 일부가 커튼처럼 가려지는 경우</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Privacy and Security */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <div className="flex items-center mb-4">
            <ShieldCheckIcon className="h-6 w-6 text-green-600 mr-2" />
            <h2 className="text-2xl font-bold text-gray-900">개인정보 보호</h2>
          </div>
          <div className="space-y-4 text-gray-700">
            <p>
              <strong>데이터 보안</strong><br />
              • 모든 상담 내용은 암호화되어 저장됩니다<br />
              • HIPAA 규정을 준수하여 의료 정보를 보호합니다<br />
              • 환자 동의 없이 제3자와 정보를 공유하지 않습니다
            </p>
            <p>
              <strong>정보 활용</strong><br />
              • 서비스 개선을 위한 통계 분석에만 사용됩니다<br />
              • 개인 식별이 불가능한 형태로 처리됩니다<br />
              • 언제든지 데이터 삭제를 요청할 수 있습니다
            </p>
          </div>
        </div>

        {/* Legal Disclaimer */}
        <div className="bg-gray-50 rounded-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">법적 고지사항</h2>
          <div className="space-y-4 text-gray-700 text-sm">
            <p>
              1. 본 서비스는 대한민국 의료법에 따라 운영되며, 의료 행위가 아닌 건강 정보 제공 서비스입니다.
            </p>
            <p>
              2. AI 상담 내용은 참고용이며, 법적 의료 자문으로 간주되지 않습니다.
            </p>
            <p>
              3. 서비스 이용으로 인한 직간접적 손해에 대해 법적 책임 범위는 관련 법령에 따릅니다.
            </p>
            <p>
              4. 의료진 연결 서비스는 별도의 의료 서비스 계약에 따라 제공됩니다.
            </p>
            <p>
              5. 본 고지사항은 관련 법령 개정에 따라 변경될 수 있습니다.
            </p>
          </div>
        </div>

        {/* User Responsibilities */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">이용자 책임사항</h2>
          <ul className="space-y-2 text-gray-700">
            <li className="flex items-start">
              <span className="text-blue-600 mr-2">•</span>
              정확한 증상과 병력 정보를 제공해야 합니다
            </li>
            <li className="flex items-start">
              <span className="text-blue-600 mr-2">•</span>
              AI 상담 내용만으로 자가 진단이나 치료를 시도하지 마세요
            </li>
            <li className="flex items-start">
              <span className="text-blue-600 mr-2">•</span>
              증상이 악화되거나 지속될 경우 즉시 의료기관을 방문하세요
            </li>
            <li className="flex items-start">
              <span className="text-blue-600 mr-2">•</span>
              처방받은 약물이 있다면 의사의 지시를 따르세요
            </li>
            <li className="flex items-start">
              <span className="text-blue-600 mr-2">•</span>
              정기적인 안과 검진을 받으세요
            </li>
          </ul>
        </div>

        {/* Contact Information */}
        <div className="bg-blue-50 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            문의 및 지원
          </h2>
          <p className="text-gray-700 mb-6">
            서비스 이용에 대한 문의사항이나 의견이 있으시면 언제든지 연락주세요.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/faq"
              className="inline-block bg-white text-blue-600 px-6 py-3 rounded-lg font-medium hover:bg-gray-50 transition-colors"
            >
              자주 묻는 질문
            </Link>
            <Link
              href="/contact"
              className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              고객센터 문의
            </Link>
          </div>
        </div>

        {/* Last Updated */}
        <div className="mt-8 text-center text-sm text-gray-500">
          최종 업데이트: 2025년 1월 3일
        </div>
      </div>
    </div>
  );
}