# 단계 완료 추적 시스템 종합 분석 보고서

**작성일**: 2025-10-26
**작성자**: Claude Code
**목적**: 환자 상담 진행도 추적 및 의사 대시보드 데이터 동기화 구현을 위한 종합 분석

---

## 📋 Executive Summary

### 사용자 요구사항
> "환자가 /consultation 페이지에서 3단계까지 완료했다면, 나중에 리로딩해서 보면 3단계 완료로 보이면 좋겠어. 그리고 이것이 의사 쪽 AI 상담 진행도와 상담이력 탭에 보여야해."

### 핵심 문제
1. ❌ **단계 완료가 기록되지 않음** - `markStepCompleted`가 호출되는 곳이 없음
2. ❌ **세션 재개 로직 미흡** - 완료된 단계와 진행중인 단계를 구분하지 못함
3. ✅ **의사 환자 상세 페이지** - 구현되어 있으나 데이터가 비어있음
4. ❌ **의사 상담 이력 페이지** - 백엔드 통합 미완료 (빈 배열 사용)

---

## 🔍 상세 분석

### 1. 현재 데이터 플로우

```
[환자] /consultation 페이지
    ↓
1. "비디오 상담 시작하기" 클릭
    ↓
2. startVideoSession() 호출
    ↓
3. 백엔드 세션 생성 (✅ 완료)
   - sessionId 생성
   - status: 'in_progress'
   - completedSteps: [] ← ⚠️ 항상 빈 배열
   - currentStepId: 'basic-info'
    ↓
4. 환자가 단계별 질문 클릭
    ↓
5. 비디오 시청 (handleGuidedQuestionClick)
    ↓
6. Q&A 자동 저장 (✅ 완료)
   - useEffect로 addQAToSession API 호출
   - qaHistory 배열에 추가됨
    ↓
7. ⚠️ 단계 완료 처리 없음
   - markStepCompleted() 호출되지 않음
   - completedSteps 업데이트 안됨
   - 백엔드로 completedSteps 동기화 안됨
    ↓
8. 페이지 새로고침 or 재로그인
    ↓
9. 세션 재개 (resumePreviousSession)
    ↓
10. ⚠️ 항상 1단계부터 시작
    - completedSteps: [] 이므로
    - lastCompletedStep = 0
    - nextStep = 0 + 1 = 1
```

### 2. 백엔드 세션 데이터 구조

**DynamoDB `entangle-guided-sessions-prod` 테이블:**

```json
{
  "sessionId": "uuid",
  "patientId": "P20251025003",
  "doctorId": "doctor-uuid",
  "status": "in_progress",
  "currentStepId": "basic-info",
  "completedSteps": [],  // ⚠️ 항상 비어있음
  "videoProgress": {
    "step-1-video-1": 100,
    "step-2-video-1": 75
  },
  "qaHistory": [
    {
      "question": "백내장이란 무엇인가요?",
      "answer": "...",
      "stepId": "1",
      "timestamp": "2025-10-26T..."
    }
  ],
  "completionPercentage": 0,
  "startedAt": "2025-10-26T...",
  "updatedAt": "2025-10-26T..."
}
```

### 3. Frontend 코드 분석

#### 3.1 InteractiveAvatar.tsx (핵심 컴포넌트)

**세션 재개 로직 (Line 446-493):**

```typescript
useEffect(() => {
  const resumePreviousSession = async () => {
    const { user } = useAuthStore.getState();
    if (!user || user.role !== 'patient') return;

    const patientId = user.userId;
    await useConsultationStore.getState().loadSessionHistory(patientId);

    const { sessionHistory } = useConsultationStore.getState();
    const inProgressSession = sessionHistory.find(s => s.status === 'in_progress');

    if (inProgressSession) {
      await useConsultationStore.getState().resumeSession(inProgressSession.sessionId);

      // ⚠️ 문제: completedSteps가 비어있으면 항상 0
      const lastCompletedStep = Math.max(...inProgressSession.completedSteps, 0);
      const nextStep = lastCompletedStep + 1;  // 항상 1

      setCurrentGuidedStep(nextStep <= 5 ? nextStep : 5);
      setSessionState(VideoSessionState.ACTIVE);
    }
  };

  resumePreviousSession();
}, []);
```

**문제점:**
- `completedSteps`가 `[]`이면 `Math.max(...[], 0) = 0` → `nextStep = 1`
- `currentStepId`를 전혀 사용하지 않음
- 사용자 요구사항과 맞지 않음:
  - 3단계 **완료** → 4단계 시작 ✅ (이론상 가능하지만 completedSteps가 업데이트 안됨)
  - 3단계 **진행중** → 3단계 시작 ❌ (currentStepId를 사용해야 함)

**단계 질문 클릭 핸들러 (Line 203-350):**

```typescript
const handleGuidedQuestionClick = (question: string) => {
  // 질문에 따라 비디오 재생
  if (step1Question) {
    setCurrentGuidedStep(1);
    setShowGuidedVideo(true);
    setCurrentQuestion(question);
    setCurrentAnswer(step1Question.content);
    // ⚠️ markStepCompleted(1) 호출 안함
  }

  if (step2Question) {
    // 비디오 파트 선택 로직
    setCurrentGuidedStep(2);
    setShowGuidedVideo(true);
    // ⚠️ markStepCompleted(2) 호출 안함
  }

  // ... step 3, 4, 5 동일
};
```

**비디오 종료 핸들러 (Line 404-428):**

```typescript
const handleVideoEnd = () => {
  // Multi-part 비디오 처리
  if (currentGuidedStep === 2 && currentVideoPart < 3) {
    const nextPart = currentVideoPart + 1;
    setCurrentVideoPart(nextPart);
  } else if (currentGuidedStep === 3 && currentVideoPart < 2) {
    const nextPart = currentVideoPart + 1;
    setCurrentVideoPart(nextPart);
  } else if (currentGuidedStep === 4 && currentVideoPart < 2) {
    const nextPart = currentVideoPart + 1;
    setCurrentVideoPart(nextPart);
  } else {
    // ⚠️ 비디오 시리즈 완료되어도 markStepCompleted() 호출 안함
    setIsResponseComplete(true);
  }
};
```

#### 3.2 consultationStore.ts

**markStepCompleted 함수 (Line 285-301):**

```typescript
markStepCompleted: (stepId: number) => {
  const { currentSession } = get();
  if (!currentSession) return;

  if (!currentSession.completedSteps.includes(stepId)) {
    const newCompletedSteps = [...currentSession.completedSteps, stepId].sort((a, b) => a - b);
    const updatedSession = {
      ...currentSession,
      completedSteps: newCompletedSteps,
      lastActivityAt: new Date().toISOString(),
    };

    updatedSession.completionPercentage = calculateCompletionPercentage(updatedSession);

    set({ currentSession: updatedSession });

    // ⚠️ 백엔드로 completedSteps 동기화 없음
    // updateGuidedSession API 호출이 필요함
  }
}
```

**문제점:**
- 함수는 존재하지만 **호출되는 곳이 전혀 없음**
- 로컬 state만 업데이트하고 백엔드로 동기화하지 않음

### 4. 의사 대시보드 분석

#### 4.1 환자 상세 페이지 (`/doctor/patients/[id]`)

**✅ 구현 완료:**

```typescript
// Line 119-137: 세션 로드 및 폴링
useEffect(() => {
  const patientIdentifier = patient.patient_number || patient.patientNumber || '';
  if (!patientIdentifier) return;

  loadSessionHistory(patientIdentifier);  // 초기 로드

  const pollingInterval = setInterval(() => {
    loadSessionHistory(patientIdentifier);  // 10초마다 재로드
  }, 10000);

  return () => clearInterval(pollingInterval);
}, [patient, loadSessionHistory]);

// Line 139-142: 환자 세션 데이터
const patientSessions = patient ?
  getPatientSessions(patient.patient_number || patient.patientNumber || '') :
  [];

// Line 656-690: 진행중인 세션 표시
{patientSessions.filter(s => s.status === 'in_progress').map(session => (
  <div>
    <p>{session.completedSteps.length} / 5</p>  {/* ⚠️ 항상 0/5 */}
    <p>{session.qaHistory.length}</p>            {/* ✅ 정상 동작 */}
    <p>{session.completionPercentage}%</p>       {/* ⚠️ 항상 0% */}

    <StepProgressBar
      completedSteps={session.completedSteps}    {/* ⚠️ 빈 배열 */}
      currentStep={session.currentStepId}
      totalSteps={5}
    />
  </div>
))}
```

**문제점:**
- UI는 완벽하게 구현되어 있음
- 하지만 `completedSteps`가 비어있어서 진행도가 0으로 표시됨
- `qaHistory`는 정상적으로 표시됨 (백엔드 동기화가 되고 있음)

#### 4.2 상담 이력 페이지 (`/doctor/consultations`)

**❌ 미구현:**

```typescript
// Line 16-17
// No consultations available yet (backend integration pending)
const consultations: any[] = [];
const filteredConsultations: any[] = [];
```

**문제점:**
- 백엔드 통합이 전혀 안됨
- 빈 배열만 표시
- `getDoctorGuidedSessions` API 호출 필요

### 5. Backend API 확인

**✅ API 엔드포인트 정상 동작:**

```
GET  /patients/{patientId}/guided-sessions  ← consultationStore.loadSessionHistory()에서 호출
PUT  /guided-sessions/{sessionId}            ← 단계 완료 시 completedSteps 업데이트용
POST /guided-sessions/{sessionId}/qa         ← Q&A 저장 (정상 동작중)
PUT  /guided-sessions/{sessionId}/video-progress  ← 비디오 진행도 저장 (정상 동작중)
```

**updateGuidedSession 핸들러 (handler.js:596-679):**

```javascript
module.exports.updateGuidedSession = async (event) => {
  const { sessionId } = event.pathParameters;
  const updates = JSON.parse(event.body || '{}');

  // ✅ completedSteps 업데이트 지원
  if (updates.completedSteps !== undefined) {
    updateExpressions.push('completedSteps = :completedSteps');
    expressionAttributeValues[':completedSteps'] = updates.completedSteps;
  }

  // ✅ currentStepId 업데이트 지원
  if (updates.currentStepId !== undefined) {
    updateExpressions.push('currentStepId = :currentStepId');
    expressionAttributeValues[':currentStepId'] = updates.currentStepId;
  }

  await dynamoDB.send(new UpdateCommand({
    TableName: GUIDED_SESSIONS_TABLE,
    Key: { sessionId },
    UpdateExpression: `SET ${updateExpressions.join(', ')}`,
    ExpressionAttributeValues: expressionAttributeValues
  }));
};
```

**결론:** 백엔드는 준비되어 있지만, **Frontend에서 호출하지 않음**.

---

## 🎯 해결 방안

### Solution 1: 단계 완료 추적 구현

#### 1.1 단계 완료 기준 정의

각 단계는 다음 조건을 모두 만족해야 "완료"로 간주:

| 단계 | 비디오 개수 | 질문 개수 | 완료 조건 |
|------|-------------|-----------|-----------|
| 1단계 | 1개 | 1개 | 비디오 1개 시청 + 질문 1개 이상 |
| 2단계 | 3개 | 3개 | 비디오 3개 모두 시청 + 질문 1개 이상 |
| 3단계 | 2개 | 4개 | 비디오 2개 모두 시청 + 질문 1개 이상 |
| 4단계 | 2개 | 4개 | 비디오 2개 모두 시청 + 질문 1개 이상 |
| 5단계 | 1개 | 6개 | 비디오 1개 시청 + 질문 1개 이상 |

**단계 완료 로직:**

```typescript
// consultationStore.ts에 새 함수 추가
checkAndMarkStepCompleted: (stepId: number) => {
  const { currentSession, completedVideos } = get();
  if (!currentSession) return;

  // 이미 완료된 단계면 스킵
  if (currentSession.completedSteps.includes(stepId)) return;

  const step = stepData.find(s => s.id === stepId);
  if (!step) return;

  // 1. 모든 비디오 시청 확인
  const allVideosWatched = step.videos.every(video =>
    completedVideos.has(video.id)
  );

  // 2. 최소 1개 이상의 질문 확인
  const questionsAsked = currentSession.qaHistory.filter(
    qa => qa.stepId === stepId
  ).length;

  // 3. 두 조건 모두 만족하면 완료 처리
  if (allVideosWatched && questionsAsked >= 1) {
    // 로컬 state 업데이트
    const newCompletedSteps = [...currentSession.completedSteps, stepId].sort();
    const updatedSession = {
      ...currentSession,
      completedSteps: newCompletedSteps,
      currentStepId: `step-${stepId}`,
      lastActivityAt: new Date().toISOString(),
    };

    updatedSession.completionPercentage = calculateCompletionPercentage(updatedSession);
    set({ currentSession: updatedSession });

    // 백엔드 동기화
    const sessionId = currentSession.sessionId;
    const token = getAuthCookie('idToken');

    consultationApi.updateGuidedSession(sessionId, {
      completedSteps: newCompletedSteps,
      currentStepId: `step-${stepId}`,
      completionPercentage: updatedSession.completionPercentage
    }, token).catch(error => {
      console.error('Failed to sync step completion:', error);
    });

    console.log(`[Step ${stepId}] Marked as completed`);
  }
}
```

#### 1.2 호출 위치

**위치 1: Q&A 저장 후**

`InteractiveAvatar.tsx`의 useEffect (Line 352-393):

```typescript
useEffect(() => {
  if (!currentQuestion || !currentAnswer) return;

  const saveQAToBackend = async () => {
    // ... Q&A 저장 ...
    await consultationApi.addQAToSession(...);

    // ✅ Q&A 저장 후 단계 완료 확인
    useConsultationStore.getState().checkAndMarkStepCompleted(currentGuidedStep);
  };

  saveQAToBackend();
}, [currentQuestion, currentAnswer, currentGuidedStep]);
```

**위치 2: 비디오 완료 후**

`consultationStore.ts`의 markVideoCompleted (Line 351-383):

```typescript
markVideoCompleted: (videoId: string) => {
  const { completedVideos, currentSession } = get();

  if (!completedVideos.has(videoId)) {
    const newCompletedVideos = new Set(completedVideos);
    newCompletedVideos.add(videoId);
    set({ completedVideos: newCompletedVideos });

    // 비디오가 속한 단계 찾기
    const step = stepData.find(s => s.videos.some(v => v.id === videoId));
    if (step) {
      // ✅ 비디오 완료 후 단계 완료 확인
      get().checkAndMarkStepCompleted(step.id);
    }
  }
}
```

### Solution 2: 세션 재개 로직 개선

#### 2.1 요구사항 재정리

- **3단계 완료 (completedSteps: [1, 2, 3])** → 4단계부터 시작
- **3단계 진행중 (completedSteps: [1, 2], currentStepId: "step-3")** → 3단계부터 시작

#### 2.2 개선된 세션 재개 로직

`InteractiveAvatar.tsx` (Line 446-493):

```typescript
useEffect(() => {
  const resumePreviousSession = async () => {
    const { user } = useAuthStore.getState();
    if (!user || user.role !== 'patient') return;

    const patientId = user.userId;
    await useConsultationStore.getState().loadSessionHistory(patientId);

    const { sessionHistory } = useConsultationStore.getState();
    const inProgressSession = sessionHistory.find(s => s.status === 'in_progress');

    if (inProgressSession) {
      await useConsultationStore.getState().resumeSession(inProgressSession.sessionId);

      // ✅ 개선: completedSteps와 currentStepId를 모두 고려
      let resumeStep = 1;

      if (inProgressSession.completedSteps.length > 0) {
        // 완료된 단계가 있으면 마지막 완료 단계 + 1
        const lastCompletedStep = Math.max(...inProgressSession.completedSteps);
        resumeStep = lastCompletedStep + 1;
      } else if (inProgressSession.currentStepId) {
        // 완료된 단계는 없지만 currentStepId가 있으면 해당 단계부터
        const stepIdMatch = inProgressSession.currentStepId.match(/step-(\d+)/);
        if (stepIdMatch) {
          resumeStep = parseInt(stepIdMatch[1]);
        }
      }

      // 5단계를 초과하지 않도록
      resumeStep = Math.min(resumeStep, 5);

      console.log('[DEBUG] Resuming from step:', resumeStep);
      console.log('[DEBUG] Completed steps:', inProgressSession.completedSteps);
      console.log('[DEBUG] Current step ID:', inProgressSession.currentStepId);

      setCurrentGuidedStep(resumeStep);
      setSessionState(VideoSessionState.ACTIVE);

      useToastStore.getState().addToast(
        `이전 상담을 이어서 진행합니다 (${resumeStep}단계)`,
        'info'
      );
    }
  };

  resumePreviousSession();
}, []);
```

### Solution 3: currentStepId 동기화

단계 변경 시마다 currentStepId를 백엔드로 동기화:

`InteractiveAvatar.tsx`에 useEffect 추가:

```typescript
// currentGuidedStep 변경 시 백엔드 동기화
useEffect(() => {
  const syncCurrentStep = async () => {
    const { currentSession } = useConsultationStore.getState();
    if (!currentSession || !currentSession.sessionId) return;

    const sessionId = currentSession.sessionId;
    const token = getAuthCookie('idToken');

    try {
      await consultationApi.updateGuidedSession(sessionId, {
        currentStepId: `step-${currentGuidedStep}`
      }, token);

      console.log(`[DEBUG] Updated currentStepId to step-${currentGuidedStep}`);
    } catch (error) {
      console.error('[ERROR] Failed to update currentStepId:', error);
    }
  };

  syncCurrentStep();
}, [currentGuidedStep]);
```

### Solution 4: 의사 상담 이력 페이지 통합

`/doctor/consultations/page.tsx`:

```typescript
import { useEffect, useState } from 'react';
import { useConsultationStore } from '@/stores/consultationStore';
import useAuthStore from '@/stores/authStore';

export default function DoctorConsultationsPage() {
  const { user, idToken } = useAuthStore();
  const { loadDoctorSessions, getDoctorSessions } = useConsultationStore();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadConsultations = async () => {
      if (!user || user.role !== 'doctor' || !idToken) return;

      try {
        setIsLoading(true);
        await loadDoctorSessions(user.userId);
      } catch (error) {
        console.error('Failed to load consultations:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadConsultations();
  }, [user, idToken]);

  const consultations = user ? getDoctorSessions(user.userId) : [];

  // ... UI rendering with consultations data
}
```

---

## 📊 구현 우선순위

### Phase 1: 긴급 (500 에러 수정) - ✅ 완료
- [x] getGuidedSession custom authorizer 수정
- [x] updateGuidedSession custom authorizer 수정
- [x] endGuidedSession custom authorizer 수정
- [x] saveVideoProgress custom authorizer 수정
- [x] addQAToSession custom authorizer 수정
- [x] 백엔드 배포

### Phase 2: 핵심 기능 (단계 완료 추적) - 🔄 진행 필요
- [ ] consultationStore에 `checkAndMarkStepCompleted` 함수 추가
- [ ] Q&A 저장 후 단계 완료 확인 호출
- [ ] 비디오 완료 후 단계 완료 확인 호출
- [ ] `updateGuidedSession` API로 completedSteps 동기화
- [ ] 세션 재개 로직 개선
- [ ] currentStepId 동기화

### Phase 3: 의사 대시보드 개선
- [ ] 상담 이력 페이지 백엔드 통합
- [ ] 실시간 데이터 업데이트 확인

---

## 🧪 테스트 시나리오

### Test Case 1: 단계 완료 추적

```
1. 환자 P20251025003으로 로그인
2. /consultation 페이지 접속
3. "비디오 상담 시작하기" 클릭
4. 1단계 비디오 시청 (100% 완료)
5. 1단계 질문 1개 클릭
6. 브라우저 콘솔 확인:
   - "[Step 1] Marked as completed" 로그 확인
7. DynamoDB 확인:
   - completedSteps: [1]
   - currentStepId: "step-1"
8. 의사 대시보드 확인:
   - /doctor/patients/P20251025003
   - AI 상담 진행도 탭
   - "완료 단계: 1 / 5" 표시 확인
   - StepProgressBar에서 1단계 완료 표시 확인
```

### Test Case 2: 세션 재개 (단계 완료 후)

```
1. 환자 P20251025003으로 로그인
2. 3단계까지 완료 (completedSteps: [1, 2, 3])
3. 로그아웃
4. 다시 로그인
5. /consultation 페이지 접속
6. 브라우저 콘솔 확인:
   - "[DEBUG] Resuming from step: 4"
   - "[DEBUG] Completed steps: [1, 2, 3]"
7. UI 확인:
   - currentGuidedStep === 4
   - Toast: "이전 상담을 이어서 진행합니다 (4단계)"
```

### Test Case 3: 세션 재개 (단계 진행중)

```
1. 환자 P20251025003으로 로그인
2. 3단계 진행중 (completedSteps: [1, 2], currentStepId: "step-3")
   - 3단계 비디오 1개만 시청
   - 질문 아직 안함
3. 로그아웃
4. 다시 로그인
5. /consultation 페이지 접속
6. 브라우저 콘솔 확인:
   - "[DEBUG] Resuming from step: 3"
   - "[DEBUG] Completed steps: [1, 2]"
   - "[DEBUG] Current step ID: step-3"
7. UI 확인:
   - currentGuidedStep === 3
   - Toast: "이전 상담을 이어서 진행합니다 (3단계)"
```

### Test Case 4: 의사 대시보드 데이터 표시

```
1. 의사 계정으로 로그인
2. /doctor/patients/P20251025003 접속
3. "AI 상담 진행도" 탭 클릭
4. 확인 사항:
   - "완료 단계: X / 5" (X는 실제 완료된 단계 수)
   - "질문 수: Y" (Y는 qaHistory.length)
   - "완료율: Z%" (Z는 completionPercentage)
   - StepProgressBar에서 완료된 단계 시각화
   - 10초마다 자동 업데이트 (polling)
```

---

## 📝 구현 체크리스트

### Frontend

- [ ] `consultationStore.ts`
  - [ ] `checkAndMarkStepCompleted` 함수 추가
  - [ ] `markVideoCompleted`에서 단계 완료 확인 호출
  - [ ] `updateGuidedSession` API 호출 추가

- [ ] `InteractiveAvatar.tsx`
  - [ ] Q&A 저장 후 단계 완료 확인
  - [ ] 세션 재개 로직 개선
  - [ ] currentStepId 동기화 useEffect 추가

- [ ] `/doctor/consultations/page.tsx`
  - [ ] `loadDoctorSessions` API 호출
  - [ ] 상담 세션 데이터 UI 표시

### Backend

- [x] handler.js
  - [x] getGuidedSession custom authorizer 지원
  - [x] updateGuidedSession custom authorizer 지원
  - [x] completedSteps 업데이트 지원 ✅
  - [x] currentStepId 업데이트 지원 ✅

- [x] serverless.yml
  - [x] customAuthorizer 설정 ✅

### Testing

- [ ] 단계 완료 추적 테스트
- [ ] 세션 재개 테스트 (완료 후)
- [ ] 세션 재개 테스트 (진행중)
- [ ] 의사 대시보드 데이터 표시 테스트
- [ ] 실시간 폴링 테스트

---

## 🚀 배포 계획

### Step 1: 백엔드 수정 사항 배포 (✅ 완료)
```bash
cd backend/consultation-service
npx serverless deploy --stage prod
```

### Step 2: Frontend 수정 사항 배포
```bash
# Frontend는 Amplify 자동 배포
git add .
git commit -m "feat: implement step completion tracking and session resume"
git push origin main
```

### Step 3: 검증
- 500 에러 해결 확인
- 단계 완료 추적 동작 확인
- 의사 대시보드 데이터 표시 확인

---

## 📌 결론

### 현재 상태
- ✅ 백엔드: custom authorizer 수정 완료, API 준비 완료
- ✅ 의사 대시보드 UI: 완벽하게 구현되어 있음
- ❌ 단계 완료 추적: 로직 미구현
- ❌ 세션 재개: 로직 미흡
- ❌ 상담 이력 페이지: 백엔드 통합 필요

### 다음 단계
1. **긴급**: 500 에러 해결 확인 (백엔드 배포 완료)
2. **중요**: 단계 완료 추적 구현
3. **중요**: 세션 재개 로직 개선
4. **선택**: 상담 이력 페이지 백엔드 통합

### 예상 소요 시간
- Phase 2 구현: 2-3시간
- Phase 3 구현: 1-2시간
- 테스트 및 검증: 1시간
- **총 예상 시간**: 4-6시간

---

**문서 작성 완료**: 2025-10-26
**다음 작업**: Phase 2 구현 시작
