'use client';

import { useState } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';

interface FAQItem {
  question: string;
  answer: string;
  category: 'general' | 'consultation' | 'doctor' | 'technical' | 'privacy';
}

const faqData: FAQItem[] = [
  // 일반 문의
  {
    category: 'general',
    question: 'Entangle 서비스는 무엇인가요?',
    answer: 'Entangle은 AI 기반 안과 전문 상담 서비스입니다. 백내장 수술을 중심으로 전문적인 의료 상담을 제공하며, 실제 안과 전문의의 지식을 바탕으로 한 AI 아바타를 통해 24시간 상담이 가능합니다.'
  },
  {
    category: 'general',
    question: '서비스 이용 요금은 얼마인가요?',
    answer: '기본 상담은 무료로 제공되며, 프리미엄 기능 및 의사 직접 상담 연결 서비스는 유료로 제공됩니다. 자세한 요금은 요금제 페이지를 참고해주세요.'
  },
  {
    category: 'general',
    question: '회원가입이 필요한가요?',
    answer: '네, 상담 기록 저장과 맞춤형 서비스 제공을 위해 회원가입이 필요합니다. 간단한 정보만으로 빠르게 가입할 수 있습니다.'
  },
  
  // AI 상담 관련
  {
    category: 'consultation',
    question: 'AI 상담은 어떻게 진행되나요?',
    answer: 'AI 아바타와 음성 또는 텍스트로 대화할 수 있습니다. 백내장 관련 증상, 수술 과정, 회복 기간 등 다양한 질문에 전문적인 답변을 제공합니다.'
  },
  {
    category: 'consultation',
    question: 'AI 상담 내용은 신뢰할 수 있나요?',
    answer: '모든 AI 응답은 실제 안과 전문의가 검증한 의학 정보를 기반으로 합니다. 다만 개인별 정확한 진단을 위해서는 실제 의료진 방문을 권장합니다.'
  },
  {
    category: 'consultation',
    question: '상담 기록은 저장되나요?',
    answer: '네, 모든 상담 기록은 안전하게 저장되며 언제든지 확인할 수 있습니다. 개인정보는 철저히 보호됩니다.'
  },
  {
    category: 'consultation',
    question: '응급 상황에서도 이용할 수 있나요?',
    answer: '응급 상황에서는 즉시 119에 연락하거나 가까운 응급실을 방문하세요. 본 서비스는 응급 의료 서비스를 대체할 수 없습니다.'
  },
  
  // 의사 관련
  {
    category: 'doctor',
    question: '실제 의사와 상담할 수 있나요?',
    answer: '네, AI 상담 후 필요시 실제 안과 전문의와 연결해드립니다. 의사 프로필을 확인하고 예약할 수 있습니다.'
  },
  {
    category: 'doctor',
    question: '의사로 등록하려면 어떻게 해야 하나요?',
    answer: '회원가입 시 의사 옵션을 선택하고 의사 면허증과 관련 서류를 제출해주세요. 검증 후 승인되면 플랫폼에서 활동할 수 있습니다.'
  },
  {
    category: 'doctor',
    question: '의사 검증 절차는 어떻게 되나요?',
    answer: '제출된 의사 면허증과 전문의 자격증을 대한의사협회 데이터베이스와 대조하여 검증합니다. 보통 2-3일 내 완료됩니다.'
  },
  
  // 기술적 문의
  {
    category: 'technical',
    question: '어떤 브라우저를 사용해야 하나요?',
    answer: 'Chrome, Safari, Firefox, Edge 등 최신 버전의 브라우저를 권장합니다. 음성 기능 사용을 위해 마이크 권한이 필요합니다.'
  },
  {
    category: 'technical',
    question: '모바일에서도 이용 가능한가요?',
    answer: '네, 모바일 웹브라우저에서 완벽하게 작동합니다. iOS와 Android 모두 지원됩니다.'
  },
  {
    category: 'technical',
    question: '음성 인식이 잘 안 되는데 어떻게 하나요?',
    answer: '조용한 환경에서 명확하게 말씀해주세요. 브라우저 설정에서 마이크 권한이 허용되어 있는지 확인해주세요.'
  },
  
  // 개인정보 및 보안
  {
    category: 'privacy',
    question: '개인정보는 안전하게 보호되나요?',
    answer: '모든 데이터는 암호화되어 저장되며, HIPAA 규정을 준수합니다. 개인정보는 의료 상담 목적으로만 사용됩니다.'
  },
  {
    category: 'privacy',
    question: '상담 내용을 삭제할 수 있나요?',
    answer: '네, 언제든지 상담 기록을 삭제할 수 있습니다. 프로필 설정에서 데이터 관리 옵션을 이용해주세요.'
  },
  {
    category: 'privacy',
    question: '제3자와 정보가 공유되나요?',
    answer: '환자의 명시적 동의 없이는 어떤 제3자와도 정보를 공유하지 않습니다. 자세한 내용은 개인정보처리방침을 참고해주세요.'
  }
];

const categories = [
  { id: 'all', name: '전체', value: 'all' as const },
  { id: 'general', name: '일반 문의', value: 'general' as const },
  { id: 'consultation', name: 'AI 상담', value: 'consultation' as const },
  { id: 'doctor', name: '의사 관련', value: 'doctor' as const },
  { id: 'technical', name: '기술 지원', value: 'technical' as const },
  { id: 'privacy', name: '개인정보', value: 'privacy' as const }
];

export default function FAQPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  const filteredFAQs = selectedCategory === 'all' 
    ? faqData 
    : faqData.filter(item => item.category === selectedCategory);

  const toggleExpanded = (index: number) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedItems(newExpanded);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            자주 묻는 질문
          </h1>
          <p className="text-lg text-gray-600">
            Entangle 서비스 이용에 대한 궁금증을 해결해드립니다
          </p>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.value)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                selectedCategory === category.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>

        {/* FAQ Items */}
        <div className="space-y-4">
          {filteredFAQs.map((item, index) => (
            <div
              key={index}
              className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden"
            >
              <button
                onClick={() => toggleExpanded(index)}
                className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-gray-50 transition-colors"
              >
                <span className="font-medium text-gray-900 pr-4">
                  {item.question}
                </span>
                {expandedItems.has(index) ? (
                  <ChevronUpIcon className="h-5 w-5 text-gray-500 flex-shrink-0" />
                ) : (
                  <ChevronDownIcon className="h-5 w-5 text-gray-500 flex-shrink-0" />
                )}
              </button>
              {expandedItems.has(index) && (
                <div className="px-6 py-4 border-t border-gray-100">
                  <p className="text-gray-700 leading-relaxed">
                    {item.answer}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Contact Section */}
        <div className="mt-12 text-center bg-blue-50 rounded-lg p-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            더 궁금한 점이 있으신가요?
          </h2>
          <p className="text-gray-600 mb-6">
            고객센터로 문의해주시면 친절하게 답변해드리겠습니다.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="mailto:support@entangle.ai"
              className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
              이메일 문의
            </a>
            <a
              href="tel:1588-0000"
              className="inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
            >
              전화 문의: 1588-0000
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}