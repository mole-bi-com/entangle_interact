# 비디오 상담 데이터 동기화 문제 분석 보고서

**작성일**: 2025-10-26
**이슈**: 환자가 `/consultation` 페이지에서 비디오를 시청한 내역이 의사 페이지(`/doctor/patients/[id]`, `/doctor/consultations`)에 표시되지 않는 문제

---

## 🔍 문제 요약

환자가 https://app.entanglecare.com/consultation 에서 AI 상담 비디오를 시청하고 질문을 클릭해도, 의사가 다음 페이지에서 해당 데이터를 볼 수 없습니다:
- `/doctor/patients/P20251025003` - AI상담 진행도 탭
- `/doctor/consultations` - 상담 이력 페이지

---

## 🎯 근본 원인

### **핵심 문제: 백엔드 세션 생성 누락**

환자가 상담 페이지에서 "비디오 상담 시작하기" 버튼을 클릭할 때, **백엔드에 상담 세션이 생성되지 않습니다**.

#### 상세 분석

**1. 환자 상담 페이지 구현 현황**

파일: `frontend/components/InteractiveAvatar.tsx`

```typescript
// Line 162-165: 비디오 세션 시작 함수
const startVideoSession = useMemoizedFn(async () => {
  console.log("[DEBUG] Starting video-only consultation session");
  setSessionState(VideoSessionState.ACTIVE);  // ⚠️ 로컬 state만 변경
});
```

**문제점**:
- ✅ 로컬 state 변경: `VideoSessionState.ACTIVE`로 설정
- ❌ **백엔드 API 호출 없음**: `consultationStore.startNewSession()` 호출 누락
- ❌ **세션 ID 없음**: 이후 모든 비디오 진행률/Q&A 저장 실패

**2. ConsultationStore 구현 현황**

파일: `frontend/stores/consultationStore.ts`

```typescript
// Line 132-164: 백엔드 세션 생성 함수 (사용되지 않음)
startNewSession: async (patientId: string, doctorId?: string) => {
  try {
    set({ isLoadingSession: true });

    // ✅ 백엔드 API 호출
    const token = getAuthCookie('idToken');
    const apiSession = await consultationApi.createGuidedSession(patientId, doctorId, token);

    // ✅ 세션 데이터 저장
    const newSession: ConsultationSession = {
      sessionId: apiSession.sessionId,
      patientId: apiSession.patientId,
      // ... session 데이터
    };

    set({ currentSession: newSession, isLoadingSession: false });
    return newSession;
  } catch (error) {
    // ... error handling
  }
}
```

**문제점**:
- ✅ 함수는 정상적으로 구현되어 있음
- ❌ **`InteractiveAvatar` 컴포넌트에서 호출되지 않음**

**3. 비디오 진행률 저장 시도**

파일: `frontend/stores/consultationStore.ts`

```typescript
// Line 351-383: 비디오 완료 시 백엔드 저장 시도
markVideoCompleted: (videoId: string) => {
  const { completedVideos, currentSession } = get();

  // ... local state update

  // ⚠️ currentSession이 null이면 sessionId가 없어서 실패
  if (currentSession) {
    set({ /* ... */ });

    const sessionId = currentSession.sessionId;
    if (sessionId) {
      const token = getAuthCookie('idToken');

      // 백엔드 API 호출 (sessionId가 없으면 실패)
      consultationApi.saveVideoProgress(sessionId, videoId, 100, token)
        .catch((error: any) => {
          console.error('Failed to sync video progress to backend:', error);
          useToastStore.getState().addToast('비디오 진행 상황 저장에 실패했습니다.', 'warning');
        });
    }
  }
}
```

**결과**:
- `currentSession`이 `null`이므로 백엔드 API 호출이 실행되지 않음
- 환자의 비디오 시청 데이터가 백엔드에 저장되지 않음

**4. 의사 페이지 데이터 조회**

파일: `frontend/app/doctor/patients/[id]/page.tsx`

```typescript
// Line 119-137: 환자 세션 데이터 로드
useEffect(() => {
  if (!patient) return;

  const patientIdentifier = patient.patient_number || patient.patientNumber || '';
  if (!patientIdentifier) return;

  // ✅ 백엔드에서 세션 데이터 조회
  loadSessionHistory(patientIdentifier);

  // ✅ 10초마다 폴링
  const pollingInterval = setInterval(() => {
    loadSessionHistory(patientIdentifier);
  }, 10000);

  return () => clearInterval(pollingInterval);
}, [patient, loadSessionHistory]);
```

**결과**:
- 백엔드에 세션이 없으므로 빈 배열 `[]` 반환
- AI상담 진행도 탭에 "아직 AI 상담 이력이 없습니다" 메시지 표시

---

## 📊 데이터 흐름 분석

### 현재 상태 (문제 발생)

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. 환자가 "비디오 상담 시작하기" 클릭                          │
│    └─> InteractiveAvatar.startVideoSession()                    │
│        └─> setSessionState(ACTIVE) ✅                            │
│        └─> consultationStore.startNewSession() ❌ 호출 안됨       │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 2. 환자가 비디오 시청 및 질문 클릭                             │
│    └─> markVideoCompleted(videoId)                              │
│        └─> currentSession === null ❌                            │
│        └─> 백엔드 저장 실패 ❌                                    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 3. 의사가 환자 관리 페이지 접속                                 │
│    └─> loadSessionHistory(patientId)                            │
│        └─> Backend API: GET /patients/{id}/guided-sessions      │
│        └─> Response: { sessions: [] } ← 세션 없음 ❌             │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 4. 의사 페이지 표시 결과                                        │
│    └─> "아직 AI 상담 이력이 없습니다" 메시지 표시 ❌            │
└─────────────────────────────────────────────────────────────────┘
```

### 정상 작동 시나리오 (수정 후)

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. 환자가 "비디오 상담 시작하기" 클릭                          │
│    └─> InteractiveAvatar.startVideoSession()                    │
│        ├─> setSessionState(ACTIVE) ✅                            │
│        └─> consultationStore.startNewSession(patientId) ✅       │
│            └─> Backend API: POST /guided-sessions               │
│            └─> Response: { session: { sessionId: "..." } } ✅   │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 2. 환자가 비디오 시청 및 질문 클릭                             │
│    └─> markVideoCompleted(videoId)                              │
│        ├─> currentSession !== null ✅                            │
│        └─> Backend API: PUT /guided-sessions/{id}/video-progress│
│        └─> 비디오 진행률 저장 성공 ✅                            │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 3. 의사가 환자 관리 페이지 접속                                 │
│    └─> loadSessionHistory(patientId)                            │
│        └─> Backend API: GET /patients/{id}/guided-sessions      │
│        └─> Response: { sessions: [...] } ← 세션 데이터 있음 ✅  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 4. 의사 페이지 표시 결과                                        │
│    ├─> AI상담 진행도: 완료 단계, 질문 수, 완료율 표시 ✅        │
│    ├─> 영상 시청 기록: Step별 완료 상태 표시 ✅                 │
│    └─> Q&A 이력: 질문과 답변 내역 표시 ✅                        │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔧 Backend API 검증

### API 엔드포인트 (정상 작동 확인)

파일: `backend/consultation-service/handler.js`

#### 1. 세션 생성 API
```javascript
// Line 490-537: POST /guided-sessions
module.exports.createGuidedSession = async (event) => {
  // ✅ 구현 완료
  const sessionId = uuidv4();
  const session = {
    sessionId,
    patientId: user.userId,
    doctorId: doctorId || user.assignedDoctorId,
    status: 'in_progress',
    currentStepId: 'basic-info',
    completedSteps: [],
    videoProgress: {},
    qaHistory: [],
    completionPercentage: 0,
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  await dynamoDB.send(new PutCommand({
    TableName: GUIDED_SESSIONS_TABLE,
    Item: session
  }));

  return createResponse(201, { message: 'Guided session created successfully', session });
}
```

#### 2. 환자 세션 조회 API
```javascript
// Line 721-795: GET /patients/{patientId}/guided-sessions
module.exports.getPatientGuidedSessions = async (event) => {
  // ✅ 구현 완료 (GSI 쿼리 사용)
  const result = await dynamoDB.send(new QueryCommand({
    TableName: GUIDED_SESSIONS_TABLE,
    IndexName: 'patientId-startedAt-index',
    KeyConditionExpression: 'patientId = :patientId',
    ExpressionAttributeValues: { ':patientId': patientId },
    ScanIndexForward: false
  }));

  return createResponse(200, { sessions: result.Items || [] });
}
```

#### 3. 비디오 진행률 저장 API
```javascript
// Line 845-898: PUT /guided-sessions/{sessionId}/video-progress
module.exports.saveVideoProgress = async (event) => {
  // ✅ 구현 완료
  const { sessionId } = event.pathParameters;
  const { videoId, progress } = JSON.parse(event.body || '{}');

  const session = result.Item;
  const videoProgress = session.videoProgress || {};
  videoProgress[videoId] = progress;

  await dynamoDB.send(new UpdateCommand({
    TableName: GUIDED_SESSIONS_TABLE,
    Key: { sessionId },
    UpdateExpression: 'SET videoProgress = :videoProgress, updatedAt = :now',
    ExpressionAttributeValues: {
      ':videoProgress': videoProgress,
      ':now': new Date().toISOString()
    }
  }));

  return createResponse(200, { message: 'Video progress saved successfully' });
}
```

#### 4. Q&A 저장 API
```javascript
// Line 901-959: POST /guided-sessions/{sessionId}/qa
module.exports.addQAToSession = async (event) => {
  // ✅ 구현 완료
  const { question, answer, stepId } = JSON.parse(event.body || '{}');

  const qaHistory = session.qaHistory || [];
  qaHistory.push({
    question,
    answer,
    stepId,
    timestamp: new Date().toISOString()
  });

  await dynamoDB.send(new UpdateCommand({
    TableName: GUIDED_SESSIONS_TABLE,
    Key: { sessionId },
    UpdateExpression: 'SET qaHistory = :qaHistory, updatedAt = :now',
    ExpressionAttributeValues: {
      ':qaHistory': qaHistory,
      ':now': new Date().toISOString()
    }
  }));

  return createResponse(200, { message: 'Q&A added successfully' });
}
```

**결론**: 백엔드 API는 모두 정상적으로 구현되어 있습니다.

---

## 🗄️ DynamoDB 테이블 구조

### GUIDED_SESSIONS_TABLE (entangle-guided-sessions-prod)

**Primary Key**:
- Partition Key: `sessionId` (String)

**Attributes**:
```typescript
{
  sessionId: string;           // Session unique ID
  patientId: string;           // Patient's Cognito userId
  doctorId?: string;           // Doctor's userId
  status: 'in_progress' | 'completed' | 'abandoned';
  currentStepId: string;       // Current consultation step
  completedSteps: string[];    // Array of completed step IDs
  videoProgress: {             // Object mapping videoId to progress percentage
    [videoId: string]: number;
  };
  qaHistory: Array<{           // Q&A interaction history
    question: string;
    answer: string;
    stepId: string;
    timestamp: string;
  }>;
  completionPercentage: number;
  startedAt: string;           // ISO timestamp
  updatedAt: string;           // ISO timestamp
  completedAt?: string;        // ISO timestamp
  aiSummary?: object;          // AI-generated summary
}
```

**Global Secondary Indexes**:
1. `patientId-startedAt-index`:
   - Partition Key: `patientId`
   - Sort Key: `startedAt`
   - Purpose: 특정 환자의 모든 세션 조회 (최신순)

2. `doctorId-startedAt-index`:
   - Partition Key: `doctorId`
   - Sort Key: `startedAt`
   - Purpose: 특정 의사의 모든 환자 세션 조회 (최신순)

---

## ⚠️ 영향 범위

### 영향받는 기능들

1. **환자 측**:
   - ❌ 비디오 시청 진행률이 저장되지 않음
   - ❌ 질문 클릭 시 Q&A 이력이 저장되지 않음
   - ❌ 상담 세션 이력이 생성되지 않음

2. **의사 측**:
   - ❌ 환자 관리 페이지에서 AI상담 진행도를 볼 수 없음
   - ❌ 환자가 어떤 비디오를 시청했는지 확인 불가
   - ❌ 환자가 어떤 질문을 클릭했는지 확인 불가
   - ❌ 상담 이력 페이지에서 데이터를 볼 수 없음

3. **데이터 분석**:
   - ❌ 환자의 상담 패턴 분석 불가
   - ❌ 인기 있는 질문 통계 수집 불가
   - ❌ 비디오 완료율 측정 불가

---

## ✅ 해결 방안

### Solution 1: 간단한 통합 (권장)

**파일**: `frontend/components/InteractiveAvatar.tsx`

**변경 위치**: Line 162-165

**수정 전**:
```typescript
const startVideoSession = useMemoizedFn(async () => {
  console.log("[DEBUG] Starting video-only consultation session");
  setSessionState(VideoSessionState.ACTIVE);
});
```

**수정 후**:
```typescript
const startVideoSession = useMemoizedFn(async () => {
  console.log("[DEBUG] Starting video-only consultation session");

  // 1. Get patient ID from auth store
  const { user } = useAuthStore.getState();
  if (!user || user.role !== 'patient') {
    console.error('[ERROR] User is not a patient or not authenticated');
    return;
  }

  try {
    // 2. Create backend session
    const patientId = user.userId; // Cognito userId
    const doctorId = user.assignedDoctorId; // Optional

    const newSession = await useConsultationStore.getState().startNewSession(patientId, doctorId);
    console.log('[SUCCESS] Backend session created:', newSession.sessionId);

    // 3. Update local UI state
    setSessionState(VideoSessionState.ACTIVE);
  } catch (error) {
    console.error('[ERROR] Failed to create backend session:', error);
    useToastStore.getState().addToast('상담 세션 생성에 실패했습니다. 다시 시도해주세요.', 'error');
  }
});
```

**필요한 import 추가**:
```typescript
import useAuthStore from '@/stores/authStore';
import { useConsultationStore } from '@/stores/consultationStore';
import { useToastStore } from '@/stores/toastStore';
```

### Solution 2: 질문 클릭 시 Q&A 저장

**파일**: `frontend/components/InteractiveAvatar.tsx`

**변경 위치**: Line 167-314 (`handleGuidedQuestionClick` 함수)

**추가 코드**:
```typescript
const handleGuidedQuestionClick = (question: string) => {
  console.log("[DEBUG] 가이드 질문 클릭:", question);

  // ... 기존 로직 (stepData에서 질문 찾기)

  // 추가: Backend에 Q&A 저장
  const { currentSession } = useConsultationStore.getState();
  if (currentSession && currentSession.sessionId) {
    const sessionId = currentSession.sessionId;
    const stepId = currentGuidedStep.toString(); // 현재 단계 ID
    const answer = currentAnswer || ''; // 답변 내용

    // Backend API 호출 (비동기, fire-and-forget)
    consultationApi.addQAToSession(sessionId, question, answer, stepId)
      .then(() => {
        console.log('[SUCCESS] Q&A saved to backend');

        // Zustand store도 업데이트
        useConsultationStore.getState().addQAInteraction({
          stepId: currentGuidedStep,
          questionId: `q-${Date.now()}`,
          questionText: question,
          answerText: answer,
          answerSource: 'ai',
          askedAt: new Date().toISOString(),
          responseCompletedAt: new Date().toISOString(),
          responseDuration: 0
        });
      })
      .catch((error) => {
        console.error('[ERROR] Failed to save Q&A to backend:', error);
      });
  }

  // ... 기존 로직 계속
};
```

### Solution 3: 세션 종료 시 completedAt 업데이트

**추가 기능**: 환자가 상담을 완료하거나 페이지를 떠날 때 세션 종료

**파일**: `frontend/components/InteractiveAvatar.tsx`

```typescript
// Component unmount 시 세션 종료
useEffect(() => {
  return () => {
    const { currentSession } = useConsultationStore.getState();
    if (currentSession && currentSession.status === 'in_progress') {
      // 세션 종료 (fire-and-forget)
      consultationApi.endGuidedSession(currentSession.sessionId)
        .catch(error => console.error('Failed to end session:', error));
    }
  };
}, []);
```

---

## 🧪 테스트 시나리오

### 수정 후 검증 단계

1. **환자 측 테스트**:
   ```
   1. 환자 로그인 (patientNumber + birthDate)
   2. /consultation 페이지 접속
   3. "비디오 상담 시작하기" 버튼 클릭
   4. 브라우저 콘솔 확인: "[SUCCESS] Backend session created: {sessionId}" 메시지 확인
   5. Step 1 비디오 시청 (95% 이상)
   6. Step 1 질문 클릭 (예: "백내장이란 무엇인가요?")
   7. 브라우저 콘솔 확인: "[SUCCESS] Q&A saved to backend" 메시지 확인
   ```

2. **의사 측 검증**:
   ```
   1. 의사 로그인
   2. /doctor/patients/P20251025003 페이지 접속
   3. "AI 상담 진행도" 탭 클릭
   4. 확인 사항:
      - "현재 진행중인 상담" 카드 표시 ✅
      - 완료 단계: 1 / 5 ✅
      - 질문 수: 1 ✅
      - 완료율: XX% ✅
      - 영상 시청 기록: Step 1 완료 표시 ✅
      - Q&A 이력: 클릭한 질문과 답변 표시 ✅
   ```

3. **Backend 데이터 검증**:
   ```bash
   # DynamoDB에서 세션 데이터 조회
   aws dynamodb query \
     --table-name entangle-guided-sessions-prod \
     --index-name patientId-startedAt-index \
     --key-condition-expression "patientId = :pid" \
     --expression-attribute-values '{":pid":{"S":"환자_userId"}}'

   # 확인 사항:
   # - sessionId 존재 ✅
   # - videoProgress: { "step-1-info": 100 } ✅
   # - qaHistory: [{ question: "...", answer: "...", stepId: "1" }] ✅
   ```

---

## 📋 체크리스트

### 코드 수정 전 확인 사항
- [ ] 현재 환자 인증 방식 확인 (patientNumber vs Cognito userId)
- [ ] `useAuthStore`에서 `user.userId` 필드 존재 여부 확인
- [ ] `NEXT_PUBLIC_CONSULTATION_SERVICE_URL` 환경 변수 설정 확인
- [ ] Backend API Gateway 엔드포인트 정상 작동 확인

### 코드 수정 체크리스트
- [ ] `InteractiveAvatar.tsx` - `startVideoSession()` 함수 수정
- [ ] `InteractiveAvatar.tsx` - `handleGuidedQuestionClick()` 함수에 Q&A 저장 추가
- [ ] `InteractiveAvatar.tsx` - `handleVideoEnd()` 함수에 비디오 완료 저장 추가
- [ ] `InteractiveAvatar.tsx` - Component unmount 시 세션 종료 추가
- [ ] Import 문 추가 (`useAuthStore`, `useConsultationStore`, `consultationApi`)

### 테스트 체크리스트
- [ ] 환자: 상담 시작 시 백엔드 세션 생성 확인
- [ ] 환자: 비디오 시청 진행률 백엔드 저장 확인
- [ ] 환자: 질문 클릭 시 Q&A 백엔드 저장 확인
- [ ] 의사: 환자 관리 페이지에서 AI상담 진행도 표시 확인
- [ ] 의사: 영상 시청 기록 표시 확인
- [ ] 의사: Q&A 이력 표시 확인
- [ ] DynamoDB: `GUIDED_SESSIONS_TABLE`에 데이터 저장 확인

---

## 🔗 관련 파일 목록

### Frontend
- `frontend/components/InteractiveAvatar.tsx` - 비디오 상담 메인 컴포넌트
- `frontend/stores/consultationStore.ts` - 상담 세션 Zustand store
- `frontend/lib/api/consultationApi.ts` - 상담 API 클라이언트
- `frontend/app/consultation/page.tsx` - 환자 상담 페이지
- `frontend/app/doctor/patients/[id]/page.tsx` - 의사 환자 관리 페이지
- `frontend/app/doctor/consultations/page.tsx` - 의사 상담 이력 페이지 (미구현)

### Backend
- `backend/consultation-service/handler.js` - 상담 서비스 Lambda 핸들러
- `backend/consultation-service/serverless.yml` - Serverless Framework 설정

### Database
- DynamoDB Table: `entangle-guided-sessions-prod`
  - GSI: `patientId-startedAt-index`
  - GSI: `doctorId-startedAt-index`

---

## 📝 추가 고려사항

### 1. 환자 인증 방식 문제

**현재 이슈**:
- 의사가 등록한 환자는 `patient_number` (예: P20251025003)로 식별됩니다.
- 이들은 Cognito 계정이 없으므로 `userId`가 없습니다.
- Backend `getPatientGuidedSessions` API는 이를 감지하여 빈 배열을 반환합니다 (Line 763-769).

**해결책**:
```javascript
// backend/consultation-service/handler.js Line 763-769
if (/^P\d+/.test(patientId)) {
  console.log('[getPatientGuidedSessions] Patient number detected (not Cognito userId), returning empty sessions');
  return createResponse(200, {
    sessions: [],
    message: 'Patient does not have a Cognito account yet. No guided sessions available.'
  });
}
```

**권장 사항**:
- 환자가 `/patient-login`으로 로그인할 때, Cognito 계정을 자동 생성하거나
- 환자가 직접 회원가입 후 의사가 patient_number를 연결하는 방식으로 개선 필요

### 2. 의사 상담 이력 페이지 구현

**현재 상태**:
- `/doctor/consultations` 페이지는 하드코딩된 빈 배열 사용
- Backend integration pending 상태

**권장 구현**:
```typescript
// frontend/app/doctor/consultations/page.tsx
useEffect(() => {
  const loadAllSessions = async () => {
    if (!user || !idToken) return;

    try {
      const sessions = await consultationApi.getDoctorGuidedSessions(user.userId, idToken);
      setConsultations(sessions);
    } catch (error) {
      console.error('Failed to load doctor sessions:', error);
    }
  };

  loadAllSessions();
}, [user, idToken]);
```

### 3. 실시간 동기화 개선

**현재 방식**:
- 의사 페이지에서 10초마다 폴링 (Line 130-132)

**개선 방안**:
- WebSocket 또는 Server-Sent Events (SSE) 사용
- AWS AppSync (GraphQL Subscriptions) 도입
- DynamoDB Streams → Lambda → SNS/WebSocket 파이프라인 구축

---

## 📚 참고 문서

- [Backend API Spec](../developer/BACKEND_API_SPEC.md)
- [Consultation Mode Design](../architecture/CONSULTATION_MODE_DESIGN.md)
- [Video System Design](../architecture/VIDEO_SYSTEM_DESIGN.md)
- [Database Schemas](../database/schemas/README.md)

---

**작성자**: Claude Code
**검토 필요**: Frontend Lead, Backend Lead
**우선순위**: 🔴 High (핵심 기능 비정상 작동)
