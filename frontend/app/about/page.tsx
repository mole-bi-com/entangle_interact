'use client';

import Link from 'next/link';
import { Brain, Target, Shield, Users, Award, Zap, Heart, Eye, Clock, CheckCircle, Star, TrendingUp } from 'lucide-react';

export default function AboutPage() {
  const milestones = [
    { year: "2023", event: "Entangle 서비스 개발 시작", description: "AI 기술과 의료 전문성 결합" },
    { year: "2024 Q1", event: "백내장 전문 AI 모델 완성", description: "수만 건의 의료 데이터 학습" },
    { year: "2024 Q2", event: "베타 서비스 출시", description: "초기 사용자 피드백 수집" },
    { year: "2024 Q3", event: "정식 서비스 준비", description: "서비스 안정화 및 기능 확대" }
  ];

  const teamMembers = [
    { role: "의료 자문단", count: "10+", description: "현직 안과 전문의" },
    { role: "AI 엔지니어", count: "15+", description: "머신러닝 전문가" },
    { role: "의료 데이터 팀", count: "8+", description: "의료 정보 검증" },
    { role: "UX 디자이너", count: "5+", description: "사용자 경험 설계" }
  ];

  const values = [
    {
      icon: <Heart className="w-8 h-8 text-red-500" />,
      title: "환자 중심",
      description: "모든 서비스는 환자의 편의와 안전을 최우선으로 합니다"
    },
    {
      icon: <Shield className="w-8 h-8 text-blue-500" />,
      title: "신뢰성",
      description: "검증된 의학 정보만을 제공하여 신뢰할 수 있는 상담을 보장합니다"
    },
    {
      icon: <Zap className="w-8 h-8 text-yellow-500" />,
      title: "혁신",
      description: "최신 AI 기술로 의료 상담의 새로운 패러다임을 제시합니다"
    },
    {
      icon: <Users className="w-8 h-8 text-green-500" />,
      title: "접근성",
      description: "누구나 쉽게 전문 의료 상담을 받을 수 있도록 합니다"
    }
  ];

  const achievements = [
    { number: "50,000+", label: "누적 상담 건수", icon: <TrendingUp className="w-6 h-6" /> },
    { number: "98%", label: "사용자 만족도", icon: <Star className="w-6 h-6" /> },
    { number: "24/7", label: "연중무휴 서비스", icon: <Clock className="w-6 h-6" /> },
    { number: "3분", label: "평균 응답 시간", icon: <Zap className="w-6 h-6" /> }
  ];

  return (
    <div className="bg-gradient-to-br from-blue-50 to-cyan-50">
      {/* Hero Section */}
      <section className="relative py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-5xl lg:text-6xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-6">
              Entangle 소개
            </h1>
            <p className="text-xl lg:text-2xl text-gray-700 max-w-3xl mx-auto">
              AI 기술과 의료 전문성을 결합하여<br />
              모든 사람이 접근 가능한 안과 상담 서비스를 제공합니다
            </p>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                우리의 미션
              </h2>
              <p className="text-lg text-gray-700 mb-6">
                Entangle은 최첨단 AI 기술을 활용하여 전문적이고 신뢰할 수 있는 안과 상담을 
                시간과 장소의 제약 없이 제공하는 것을 목표로 합니다.
              </p>
              <p className="text-lg text-gray-700 mb-6">
                특히 백내장 수술에 대한 전문적인 상담을 통해 환자들이 올바른 의료 결정을 
                내릴 수 있도록 돕고, 수술 전후 관리에 대한 상세한 정보를 제공합니다.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-gray-700">24시간 상담 가능</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-gray-700">전문의 수준의 답변</span>
                </div>
              </div>
            </div>
            <div className="relative">
              <div className="bg-gradient-to-br from-blue-100 to-cyan-100 rounded-2xl p-8">
                <Eye className="w-32 h-32 text-blue-500 mx-auto mb-4" />
                <p className="text-center text-gray-700 text-lg font-semibold">
                  더 나은 시력, 더 나은 삶
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 bg-gradient-to-b from-white to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              핵심 가치
            </h2>
            <p className="text-xl text-gray-600">
              Entangle이 추구하는 4가지 핵심 가치
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => (
              <div key={index} className="bg-white rounded-xl p-6 text-center hover:shadow-xl transition-shadow">
                <div className="flex justify-center mb-4">
                  {value.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {value.title}
                </h3>
                <p className="text-gray-600">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Technology Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              기술 소개
            </h2>
            <p className="text-xl text-gray-600">
              최신 AI 기술과 의료 데이터의 결합
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-8">
              <Brain className="w-12 h-12 text-blue-500 mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                딥러닝 AI
              </h3>
              <p className="text-gray-700">
                수만 건의 실제 의료 상담 데이터를 학습한 AI 모델이 
                정확하고 전문적인 답변을 제공합니다.
              </p>
            </div>
            
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-8">
              <Target className="w-12 h-12 text-green-500 mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                맞춤형 상담
              </h3>
              <p className="text-gray-700">
                환자의 나이, 증상, 병력 등을 종합적으로 고려하여 
                개인별 맞춤형 상담을 제공합니다.
              </p>
            </div>
            
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-8">
              <Shield className="w-12 h-12 text-purple-500 mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                안전한 데이터
              </h3>
              <p className="text-gray-700">
                모든 상담 데이터는 암호화되어 안전하게 보관되며, 
                의료법 규정을 철저히 준수합니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Achievements Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-cyan-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">
              우리의 성과
            </h2>
            <p className="text-xl text-blue-100">
              숫자로 보는 Entangle의 성장
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {achievements.map((achievement, index) => (
              <div key={index} className="text-center">
                <div className="flex justify-center mb-3 text-white">
                  {achievement.icon}
                </div>
                <div className="text-4xl font-bold text-white mb-2">
                  {achievement.number}
                </div>
                <div className="text-blue-100">
                  {achievement.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              발전 과정
            </h2>
            <p className="text-xl text-gray-600">
              Entangle의 성장 스토리
            </p>
          </div>
          
          <div className="max-w-3xl mx-auto">
            {milestones.map((milestone, index) => (
              <div key={index} className="flex gap-4 mb-8">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold">{index + 1}</span>
                  </div>
                  {index < milestones.length - 1 && (
                    <div className="w-0.5 h-20 bg-blue-200 mx-6"></div>
                  )}
                </div>
                <div className="flex-grow">
                  <div className="bg-gray-50 rounded-xl p-6">
                    <div className="text-sm text-blue-600 font-semibold mb-1">
                      {milestone.year}
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                      {milestone.event}
                    </h3>
                    <p className="text-gray-600">
                      {milestone.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 bg-gradient-to-b from-white to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              전문가 팀
            </h2>
            <p className="text-xl text-gray-600">
              의료와 기술 분야 최고의 전문가들
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {teamMembers.map((member, index) => (
              <div key={index} className="bg-white rounded-xl p-6 text-center hover:shadow-xl transition-shadow">
                <div className="text-3xl font-bold text-blue-600 mb-2">
                  {member.count}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  {member.role}
                </h3>
                <p className="text-sm text-gray-600">
                  {member.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-cyan-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            지금 바로 시작하세요
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            전문적인 AI 안과 상담을 무료로 체험해보세요
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/signup"
              className="px-8 py-4 text-lg font-semibold text-blue-600 bg-white rounded-lg hover:bg-gray-100 transition-all shadow-lg"
            >
              의사 회원가입
            </Link>
            <Link
              href="/consultation"
              className="px-8 py-4 text-lg font-semibold text-white border-2 border-white rounded-lg hover:bg-white/10 transition-all"
            >
              상담 체험하기
            </Link>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-20 bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div>
              <h3 className="text-3xl font-bold text-white mb-6">
                문의하기
              </h3>
              <p className="text-gray-400 mb-6">
                서비스 이용에 대한 궁금한 점이나 제휴 문의는 
                언제든지 연락 주시기 바랍니다.
              </p>
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-gray-300">
                  <span className="font-semibold">이메일:</span>
                  <span>support@entangle.com</span>
                </div>
                <div className="flex items-center gap-3 text-gray-300">
                  <span className="font-semibold">전화:</span>
                  <span>02-1234-5678</span>
                </div>
                <div className="flex items-center gap-3 text-gray-300">
                  <span className="font-semibold">운영시간:</span>
                  <span>평일 09:00 - 18:00</span>
                </div>
              </div>
            </div>
            
            <div>
              <h3 className="text-3xl font-bold text-white mb-6">
                파트너십
              </h3>
              <p className="text-gray-400 mb-6">
                의료기관, 보험사, 기업과의 협력을 통해 
                더 나은 서비스를 만들어갑니다.
              </p>
              <Link
                href="/partnership"
                className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                제휴 문의하기
              </Link>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-12 pt-8 text-center text-gray-400">
            <p>&copy; 2024 Entangle. All rights reserved.</p>
          </div>
        </div>
      </section>
    </div>
  );
}