# 상담 모드 시스템 설계 (Consultation Mode System)

> **작성일**: 2025-10-26
> **버전**: 1.0.0
> **상태**: 설계 단계 (Design Phase)

## 📋 목차

1. [개요](#개요)
2. [의사별 상담 모드](#의사별-상담-모드)
3. [데이터베이스 설계](#데이터베이스-설계)
4. [시스템 플로우](#시스템-플로우)
5. [구현 계획](#구현-계획)
6. [파일 구조](#파일-구조)

---

## 개요

### 목적

Entangle 플랫폼에서는 의사마다 **다른 형태의 상담 방식**을 제공합니다:

1. **Interactive Avatar Mode** (인터랙티브 아바타)
   - HeyGen Streaming Avatar SDK 사용
   - 실시간 AI 음성 대화
   - 동적 질의응답

2. **Pre-recorded Video Mode** (녹화된 비디오)
   - 미리 녹화된 가이드 비디오
   - 단계별 재생
   - 정적 콘텐츠

### 핵심 개념

```
환자 로그인 → 담당의사 확인 → 의사의 상담 모드 확인 → 해당 모드로 상담 시작
```

---

## 의사별 상담 모드

### Mode 1: Interactive Avatar (인터랙티브 아바타)

**특징:**
- ✅ 실시간 AI 대화
- ✅ 환자 질문에 즉시 답변
- ✅ 자연스러운 음성 및 립싱크
- ✅ HeyGen API 사용

**사용 시나리오:**
- 복잡한 케이스로 맞춤형 설명 필요
- 환자가 많은 질문을 할 것으로 예상
- 의사가 HeyGen 아바타를 보유

**기술 요구사항:**
- HeyGen API 키
- HeyGen Avatar ID
- 실시간 STT/TTS 처리

### Mode 2: Pre-recorded Video (녹화된 비디오)

**특징:**
- ✅ 고품질 사전 제작 콘텐츠
- ✅ 일관된 정보 전달
- ✅ 서버 비용 절감
- ✅ 오프라인 재생 가능

**사용 시나리오:**
- 표준화된 수술 설명
- 반복적인 안내 사항
- HeyGen 비용 절감 필요

**기술 요구사항:**
- 비디오 파일 저장 (S3/CloudFront)
- 비디오 재생 플레이어
- 단계별 비디오 세트

---

## 데이터베이스 설계

### Users 테이블 (의사 레코드)

**추가 필드:**

```typescript
interface DoctorUser {
  userId: string;                    // PK
  role: "doctor";
  fullName: string;

  // 상담 모드 설정
  consultationMode: "interactive_avatar" | "pre_recorded_video";

  // Interactive Avatar 모드용
  assignedAvatarId?: string;         // HeyGen Avatar ID
  avatarVoiceId?: string;            // 음성 설정

  // Pre-recorded Video 모드용
  videoSetId?: string;               // 비디오 세트 식별자
  videoBasePath?: string;            // S3 경로 (예: /videos/doctor-{userId}/)
}
```

**예시 데이터:**

```json
// 인터랙티브 아바타 사용 의사
{
  "userId": "doctor-001",
  "fullName": "김철수",
  "role": "doctor",
  "consultationMode": "interactive_avatar",
  "assignedAvatarId": "heygen-avatar-123",
  "avatarVoiceId": "korean-male-01"
}

// 녹화된 비디오 사용 의사
{
  "userId": "34385d4c-5081-70fe-8634-fce45c74b155",
  "fullName": "김용규",
  "role": "doctor",
  "consultationMode": "pre_recorded_video",
  "videoSetId": "cataract-surgery-standard-v1",
  "videoBasePath": "/videos/doctor-34385d4c/video-set-v1/"
}
```

---

## 시스템 플로우

### 1. 환자 상담 시작 플로우

```mermaid
flowchart TD
    A[환자 로그인] --> B[담당의사 ID 확인]
    B --> C[의사 정보 조회]
    C --> D{consultationMode?}

    D -->|interactive_avatar| E[HeyGen Avatar 초기화]
    D -->|pre_recorded_video| F[비디오 세트 로드]

    E --> G[실시간 AI 대화 시작]
    F --> H[단계별 비디오 재생]

    G --> I[상담 완료]
    H --> I
```

### 2. 프론트엔드 로직

```typescript
// frontend/app/consultation/page.tsx

async function initializeConsultation(patientUserId: string) {
  // 1. 환자 정보 가져오기
  const patient = await patientApi.getPatientByUserId(patientUserId);

  // 2. 담당의사 정보 가져오기
  const doctor = await userApi.getUser(patient.assignedDoctorId);

  // 3. 상담 모드에 따라 분기
  if (doctor.consultationMode === 'interactive_avatar') {
    // HeyGen Interactive Avatar 초기화
    return initializeInteractiveAvatar(doctor.assignedAvatarId);
  } else if (doctor.consultationMode === 'pre_recorded_video') {
    // 녹화된 비디오 플레이어 초기화
    return initializeVideoPlayer(doctor.videoBasePath);
  }
}
```

### 3. 백엔드 API

**새 엔드포인트:**

```
GET /doctors/{doctorId}/consultation-config
```

**응답:**

```json
{
  "doctorId": "34385d4c-5081-70fe-8634-fce45c74b155",
  "fullName": "김용규",
  "consultationMode": "pre_recorded_video",
  "config": {
    "videoSetId": "cataract-surgery-standard-v1",
    "videoBasePath": "/videos/doctor-34385d4c/video-set-v1/",
    "videos": [
      {
        "step": 1,
        "title": "백내장 수술 소개",
        "videoUrl": "/videos/doctor-34385d4c/video-set-v1/step-1-intro.mp4",
        "duration": 180
      },
      {
        "step": 2,
        "title": "수술 과정 설명",
        "videoUrl": "/videos/doctor-34385d4c/video-set-v1/step-2-process.mp4",
        "duration": 240
      }
    ]
  }
}
```

---

## 구현 계획

### Phase 1: 데이터베이스 스키마 업데이트 ✅

**작업:**
1. Users 테이블에 `consultationMode` 필드 추가
2. `assignedAvatarId` 필드 활용
3. `videoSetId`, `videoBasePath` 필드 추가

**마이그레이션 스크립트:**

```javascript
// scripts/migrations/add-consultation-mode.js

const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient({ region: 'ap-northeast-2' });

async function migrateUsers() {
  // 모든 의사 레코드 조회
  const doctors = await dynamodb.scan({
    TableName: 'entangle-users-prod',
    FilterExpression: 'role = :role',
    ExpressionAttributeValues: { ':role': 'doctor' }
  }).promise();

  // 각 의사에 기본값 설정
  for (const doctor of doctors.Items) {
    await dynamodb.update({
      TableName: 'entangle-users-prod',
      Key: { userId: doctor.userId },
      UpdateExpression: 'SET consultationMode = :mode, videoBasePath = :path',
      ExpressionAttributeValues: {
        ':mode': 'pre_recorded_video', // 기본값
        ':path': `/videos/doctor-${doctor.userId}/default/`
      }
    }).promise();
  }
}
```

### Phase 2: 관리자 UI 업데이트

**작업:**
1. 의사 관리 페이지에 상담 모드 선택 UI 추가
2. Interactive Avatar 설정 폼
3. Pre-recorded Video 업로드 인터페이스

**UI 컴포넌트:**

```tsx
// frontend/components/Admin/DoctorConsultationModeForm.tsx

export function DoctorConsultationModeForm({ doctorId }) {
  const [mode, setMode] = useState<'interactive_avatar' | 'pre_recorded_video'>('pre_recorded_video');

  return (
    <div>
      <h3>상담 모드 선택</h3>

      {/* 모드 선택 */}
      <RadioGroup value={mode} onChange={setMode}>
        <Radio value="interactive_avatar">
          인터랙티브 아바타 (HeyGen)
        </Radio>
        <Radio value="pre_recorded_video">
          녹화된 비디오
        </Radio>
      </RadioGroup>

      {/* Interactive Avatar 설정 */}
      {mode === 'interactive_avatar' && (
        <InteractiveAvatarSettings doctorId={doctorId} />
      )}

      {/* Pre-recorded Video 설정 */}
      {mode === 'pre_recorded_video' && (
        <VideoSetManagement doctorId={doctorId} />
      )}
    </div>
  );
}
```

### Phase 3: 프론트엔드 상담 페이지 리팩토링

**작업:**
1. `ConsultationPage` 컴포넌트 분기 로직 추가
2. `InteractiveAvatarConsultation` 컴포넌트 (기존)
3. `VideoConsultation` 컴포넌트 (신규)

**파일 구조:**

```
frontend/
├── app/
│   └── consultation/
│       ├── page.tsx                          # 상담 모드 라우터
│       ├── interactive-avatar/
│       │   └── page.tsx                      # 인터랙티브 아바타 상담
│       └── video/
│           └── page.tsx                      # 비디오 상담
├── components/
│   └── Consultation/
│       ├── InteractiveAvatarConsultation.tsx # HeyGen 아바타
│       ├── VideoConsultation.tsx             # 비디오 플레이어
│       └── ConsultationModeRouter.tsx        # 모드 라우터
```

### Phase 4: 비디오 파일 관리 시스템

**작업:**
1. S3 버킷 구조 설계
2. CloudFront CDN 설정
3. 비디오 업로드 API

**S3 구조:**

```
entangle-consultation-videos/
├── doctor-{doctorId}/
│   ├── video-set-v1/
│   │   ├── step-1-intro.mp4
│   │   ├── step-2-process.mp4
│   │   ├── step-3-iol.mp4
│   │   ├── step-4-recovery.mp4
│   │   └── step-5-complications.mp4
│   ├── video-set-v2/
│   │   └── ...
│   └── thumbnails/
│       ├── step-1-thumbnail.jpg
│       └── ...
```

---

## 파일 구조

### 현재 구조 (Phase 1 - 하드코딩)

```
frontend/
├── components/
│   └── InteractiveAvatar.tsx              # 하드코딩된 비디오 경로
└── public/
    └── videos/
        └── guided-consultation/
            ├── step-1-info.mp4
            ├── step-2-process-part1.mp4
            └── ...
```

### 목표 구조 (Phase 3 - 의사별 모드)

```
frontend/
├── app/
│   └── consultation/
│       ├── page.tsx                       # 모드 라우터
│       ├── interactive-avatar/
│       │   └── page.tsx
│       └── video/
│           └── page.tsx
├── components/
│   └── Consultation/
│       ├── InteractiveAvatarConsultation.tsx
│       ├── VideoConsultation.tsx
│       └── ConsultationModeRouter.tsx
└── lib/
    └── api/
        └── consultationApi.ts             # 상담 설정 API

backend/
└── consultation-service/
    └── handler.js                         # getDoctorConsultationConfig 추가

S3 (entangle-consultation-videos):
└── doctor-{doctorId}/
    └── video-set-{version}/
        ├── step-1-intro.mp4
        ├── step-2-process.mp4
        └── ...
```

---

## 구현 우선순위

### 🔴 높음 (즉시 구현)

1. ✅ 문서화 완료
2. ⏳ Users 테이블 스키마 업데이트
3. ⏳ 관리자 UI: 상담 모드 선택 기능

### 🟡 중간 (1-2주 내)

4. ⏳ 프론트엔드: ConsultationModeRouter 구현
5. ⏳ VideoConsultation 컴포넌트 개발
6. ⏳ S3 버킷 및 비디오 업로드 시스템

### 🟢 낮음 (향후)

7. ⏳ CloudFront CDN 최적화
8. ⏳ 비디오 트랜스코딩 파이프라인
9. ⏳ 시청 통계 및 분석

---

## 관련 문서

- [VIDEO_SYSTEM_DESIGN.md](./VIDEO_SYSTEM_DESIGN.md) - 비디오 시스템 전체 설계
- [AVATAR_VIDEO_MODE.md](../features/AVATAR_VIDEO_MODE.md) - 아바타 비디오 모드 상세
- [Backend API Spec](../developer/BACKEND_API_SPEC.md) - API 명세

---

**Version**: 1.0.0
**Last Updated**: 2025-10-26
**Author**: Entangle Platform Team
**Status**: 설계 단계 (Design Phase)
