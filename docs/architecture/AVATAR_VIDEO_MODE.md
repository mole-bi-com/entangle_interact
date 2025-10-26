# AI 아바타 상담 시스템 - 비디오 전용 모드

## 📺 현재 구현 상태

### ✅ 구현 완료: 비디오 기반 상담
**상태:** Production Ready (HeyGen API 없이 동작)

현재 시스템은 **사전 녹화된 비디오**를 사용하여 AI 아바타 상담을 제공합니다.

```typescript
// frontend/components/GuidedConsultation/stepData.ts
export const stepData = [
  {
    id: 1,
    title: "정보개요",
    videoUrl: "https://entangle-v2-consultations-dev.s3.ap-northeast-2.amazonaws.com/videos/step1_intro.mp4",
    // ... 비디오 파일 사용
  },
  // ... 5개 단계 모두 비디오 URL 사용
];
```

---

## 🎬 비디오 상담 시스템 구조

### 1. 단계별 비디오 콘텐츠 (5단계)

| 단계 | 제목 | 비디오 파일 | 길이 |
|-----|------|------------|------|
| 1 | 정보개요 | `step1_intro.mp4` | ~5분 |
| 2 | 수술과정이해 | `step2_surgery_process.mp4` | ~8분 |
| 3 | 인공수정체결정 | `step3_lens_selection.mp4` | ~10분 |
| 4 | 수술후관리 | `step4_post_surgery.mp4` | ~7분 |
| 5 | 종합설명 | `step5_summary.mp4` | ~5분 |

### 2. S3 비디오 저장소

```
S3 Bucket: entangle-v2-consultations-dev
Region: ap-northeast-2 (Seoul)

videos/
  ├── step1_intro.mp4
  ├── step2_surgery_process.mp4
  ├── step3_lens_selection.mp4
  ├── step4_post_surgery.mp4
  └── step5_summary.mp4
```

### 3. 비디오 재생 기능

**구현된 기능:**
- ✅ HTML5 비디오 플레이어
- ✅ 재생/일시정지 제어
- ✅ 진행률 트래킹
- ✅ 시청 완료 감지
- ✅ 자동 다음 단계 이동
- ✅ 시청 기록 저장 (DynamoDB)

**코드 위치:**
```
frontend/components/GuidedConsultation/
  ├── VideoPlayer.tsx        ← 비디오 플레이어 컴포넌트
  ├── StepNavigation.tsx     ← 단계 이동 UI
  └── stepData.ts            ← 비디오 URL 정의
```

---

## 🚀 HeyGen API 통합 계획 (향후)

### ⚠️ 현재 상태: 미구성
```bash
# frontend/.env.local
HEYGEN_API_KEY=your-heygen-api-key-here  # ← 설정되지 않음
```

### HeyGen API 통합 시 추가 기능

#### 1. 실시간 아바타 스트리밍
```typescript
// frontend/components/InteractiveAvatar.tsx (이미 구현됨, 비활성화 상태)
import StreamingAvatar from '@heygen/streaming-avatar';

// HeyGen API 사용 시 활성화 가능
const avatar = new StreamingAvatar({
  token: process.env.HEYGEN_API_KEY
});
```

#### 2. 음성 인식 + TTS
- 환자 질문을 음성으로 입력
- AI 아바타가 실시간으로 음성 응답
- 자연스러운 대화형 상담

#### 3. 맞춤형 응답
- 환자별 맞춤 설명
- 실시간 질의응답
- 감정 반응 표현

---

## 📂 관련 파일 위치

### Frontend (비디오 모드)
```
frontend/
├── components/
│   ├── GuidedConsultation/
│   │   ├── VideoPlayer.tsx           ✅ 비디오 플레이어 (사용 중)
│   │   ├── StepNavigation.tsx        ✅ 단계 이동 UI
│   │   └── stepData.ts               ✅ 비디오 URL 정의
│   └── InteractiveAvatar.tsx          ⏸️ HeyGen 아바타 (비활성)
│
└── app/
    └── consultation/page.tsx          ✅ 상담 페이지 (비디오 모드)
```

### Backend (상담 세션 관리)
```
backend/consultation-service/
└── src/
    └── handlers/
        ├── createSession.js           ✅ 세션 생성
        ├── updateVideoProgress.js     ✅ 비디오 진행률 저장
        └── addQA.js                   ✅ 질문/답변 저장
```

---

## 🔄 HeyGen API 전환 가이드 (미래)

### 1단계: API Key 발급
```bash
# https://app.heygen.com/settings 접속
# API Key 생성 후 .env.local에 추가
HEYGEN_API_KEY=your-actual-api-key-here
```

### 2단계: 코드 활성화
```typescript
// frontend/app/consultation/page.tsx
// 주석 해제:
// import InteractiveAvatar from '@/components/InteractiveAvatar';

export default function ConsultationPage() {
  return (
    <div>
      {/* 비디오 모드 (현재) */}
      {/* <GuidedConsultation /> */}

      {/* HeyGen 모드 (미래) */}
      {/* <InteractiveAvatar /> */}
    </div>
  );
}
```

### 3단계: 하이브리드 모드 (권장)
```typescript
// 환자가 선택할 수 있도록
const [mode, setMode] = useState<'video' | 'avatar'>('video');

{mode === 'video' ? (
  <GuidedConsultation />
) : (
  <InteractiveAvatar />
)}
```

---

## 💰 비용 비교

### 현재: 비디오 모드
- **S3 저장:** ~$0.023/GB/월
- **데이터 전송:** ~$0.09/GB
- **총 비용:** ~$5-10/월 (예상)
- ✅ **고정 비용, 확장성 우수**

### 미래: HeyGen API
- **기본 요금:** $29-99/월 (플랜별)
- **사용량 과금:** 분당 추가 요금
- **총 비용:** ~$100-500/월 (사용량에 따라)
- ⚠️ **변동 비용, 품질 우수**

---

## 📊 기능 비교표

| 기능 | 비디오 모드 (현재) | HeyGen API (미래) |
|-----|------------------|------------------|
| **비용** | 💚 낮음 ($5-10/월) | 🟡 높음 ($100+/월) |
| **설명 품질** | ✅ 전문 제작 영상 | ✅ AI 생성 영상 |
| **맞춤 응답** | ❌ 불가능 | ✅ 가능 |
| **실시간 대화** | ❌ 불가능 | ✅ 가능 |
| **음성 인식** | ❌ 불가능 | ✅ 가능 |
| **확장성** | ✅ 무제한 | 🟡 요금제 한계 |
| **안정성** | ✅ 높음 | 🟡 API 의존 |
| **오프라인** | ✅ 가능 (캐시) | ❌ 불가능 |

---

## 🎯 권장 전략

### 단계별 접근
1. **Phase 1 (현재):** 비디오 모드로 서비스 시작
   - 초기 사용자 확보
   - 비용 최소화
   - 콘텐츠 품질 검증

2. **Phase 2 (3-6개월 후):** 하이브리드 모드
   - 기본은 비디오
   - 프리미엄 회원에게 HeyGen 제공
   - A/B 테스트로 효과 측정

3. **Phase 3 (1년 후):** AI 아바타 주력
   - 사용자 선호도 확인 후
   - 매출이 API 비용 커버 시
   - 전체 전환 고려

---

## 🔧 개발자 참고사항

### 비디오 파일 업데이트
```bash
# 1. S3에 새 비디오 업로드
aws s3 cp step1_intro_v2.mp4 s3://entangle-v2-consultations-dev/videos/

# 2. stepData.ts 업데이트
# videoUrl 변경

# 3. 캐시 무효화 (필요시)
# CloudFront 배포된 경우
```

### HeyGen API 테스트 (API Key 있을 때)
```bash
cd frontend
npm run dev

# 브라우저 console에서:
# localStorage.setItem('avatar_mode', 'heygen')
# 페이지 새로고침
```

### 환경 변수 체크
```typescript
// 런타임에 모드 자동 감지
const hasHeyGenKey = !!process.env.HEYGEN_API_KEY &&
                      process.env.HEYGEN_API_KEY !== 'your-heygen-api-key-here';

const mode = hasHeyGenKey ? 'avatar' : 'video';
```

---

## 📝 TODO (HeyGen 통합 시)

### 기술 작업
- [ ] HeyGen API Key 발급 및 설정
- [ ] `InteractiveAvatar.tsx` 통합 테스트
- [ ] 음성 인식 API 연동 (Web Speech API or HeyGen TTS)
- [ ] 실시간 응답 백엔드 구현 (OpenAI GPT-4 + HeyGen)
- [ ] 에러 핸들링 (API 실패 시 비디오로 폴백)

### 콘텐츠 작업
- [ ] 아바타 캐릭터 디자인 및 녹화
- [ ] TTS 음성 샘플 선택
- [ ] 대화 스크립트 데이터셋 구축
- [ ] 의학 용어 발음 학습

### 비즈니스 작업
- [ ] HeyGen 라이선스 검토
- [ ] 비용 분석 및 예산 승인
- [ ] 프리미엄 요금제 설계
- [ ] 사용자 피드백 수집 계획

---

**작성일:** 2025-10-25
**상태:** 비디오 모드 운영 중, HeyGen은 선택 사항
**담당자:** Entangle 개발팀
**참고 문서:**
- [ENV_SETUP.md](../developer/ENV_SETUP.md)
- [HEYGEN_INTEGRATION_GUIDE.md](./HEYGEN_INTEGRATION_GUIDE.md) (작성 예정)
