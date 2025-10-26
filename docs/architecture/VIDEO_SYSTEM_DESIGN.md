# 상담 비디오 시스템 설계 문서

**작성일**: 2025-10-25
**상태**: Phase 1 구현 완료, Phase 2 설계 문서화됨
**목표**: 환자마다 담당의사의 맞춤형 상담 비디오 제공

---

## 📋 목차

1. [현재 구현 (Phase 1)](#현재-구현-phase-1)
2. [향후 구현 (Phase 2)](#향후-구현-phase-2)
3. [데이터베이스 구조](#데이터베이스-구조)
4. [구현 단계](#구현-단계)
5. [테스트 계획](#테스트-계획)

---

## 현재 구현 (Phase 1)

### 개요

현재 시스템은 **하드코딩된 비디오 경로**를 사용하여 모든 환자에게 동일한 상담 비디오를 제공합니다.

### 구현 위치

**파일**: `frontend/components/InteractiveAvatar.tsx`

**핵심 함수**: `getVideoSrc(step: number, part: number = 1): string`

```typescript
// Line 98-114
const getVideoSrc = (step: number, part: number = 1): string => {
  switch (step) {
    case 1:
      return "/videos/guided-consultation/step-1-info.mp4";
    case 2:
      return `/videos/guided-consultation/step-2-process-part${part}.mp4`;
    case 3:
      return `/videos/guided-consultation/step-3-iol-part${part}.mp4`;
    case 4:
      return `/videos/guided-consultation/step-4-recovery-part${part}.mp4`;
    case 5:
      return "/videos/guided-consultation/step-5-complications.mp4";
    default:
      return "";
  }
};
```

### 비디오 파일 구조 (Phase 1)

```
frontend/public/videos/guided-consultation/
├── step-1-info.mp4                    # 1단계: 백내장 정보 (단일 파트)
├── step-2-process-part1.mp4           # 2단계: 수술 과정 (파트 1)
├── step-2-process-part2.mp4           # 2단계: 수술 과정 (파트 2)
├── step-2-process-part3.mp4           # 2단계: 수술 과정 (파트 3)
├── step-3-iol-part1.mp4               # 3단계: 인공수정체 (파트 1)
├── step-3-iol-part2.mp4               # 3단계: 인공수정체 (파트 2)
├── step-3-iol-part3.mp4               # 3단계: 인공수정체 (파트 3)
├── step-4-recovery-part1.mp4          # 4단계: 회복과정 (파트 1)
├── step-4-recovery-part2.mp4          # 4단계: 회복과정 (파트 2)
├── step-4-recovery-part3.mp4          # 4단계: 회복과정 (파트 3)
└── step-5-complications.mp4           # 5단계: 합병증 (단일 파트)
```

### 상담 단계 구성

| 단계 | 제목 | 파트 수 | 총 비디오 수 |
|-----|-----|---------|------------|
| 1 | 백내장이란? | 1 | 1 |
| 2 | 수술 과정 | 3 | 3 |
| 3 | 인공수정체 선택 | 3 | 3 |
| 4 | 회복 과정 | 3 | 3 |
| 5 | 주의사항 및 합병증 | 1 | 1 |
| **합계** | | | **11개** |

### 제약사항

- ❌ 모든 환자가 동일한 비디오를 시청
- ❌ 담당의사 정보를 활용하지 않음
- ❌ 의사별 맞춤형 상담 불가능

---

## 향후 구현 (Phase 2)

### 목표

**환자마다 담당의사의 맞춤형 상담 비디오 제공**

### 핵심 개념

```
환자 → assigned_doctor_id → 의사 → assignedAvatarId → 비디오 경로
```

**예시**:
```
환자 P20251025003
  ↓ assigned_doctor_id
의사 김용규 (34385d4c-5081-70fe-8634-fce45c74b155)
  ↓ assignedAvatarId
Avatar ID "avatar-kim-yong-gyu"
  ↓
비디오 경로: /videos/doctor-avatar-kim-yong-gyu/step-1-info.mp4
```

### 비디오 파일 구조 (Phase 2)

```
frontend/public/videos/
├── default/                           # 폴백 비디오 (의사에게 아바타 미할당 시)
│   ├── step-1-info.mp4
│   ├── step-2-process-part1.mp4
│   ├── step-2-process-part2.mp4
│   ├── step-2-process-part3.mp4
│   ├── step-3-iol-part1.mp4
│   ├── step-3-iol-part2.mp4
│   ├── step-3-iol-part3.mp4
│   ├── step-4-recovery-part1.mp4
│   ├── step-4-recovery-part2.mp4
│   ├── step-4-recovery-part3.mp4
│   └── step-5-complications.mp4
│
├── doctor-avatar-kim-yong-gyu/        # 의사별 비디오 (예시)
│   ├── step-1-info.mp4
│   ├── step-2-process-part1.mp4
│   └── ... (동일 구조)
│
├── doctor-avatar-lee-min-ho/          # 의사별 비디오 (예시)
│   ├── step-1-info.mp4
│   ├── step-2-process-part1.mp4
│   └── ... (동일 구조)
│
└── doctor-avatar-park-soo-jin/        # 의사별 비디오 (예시)
    ├── step-1-info.mp4
    ├── step-2-process-part1.mp4
    └── ... (동일 구조)
```

### Phase 2 구현 계획

#### 1. InteractiveAvatar 컴포넌트 수정

**파일**: `frontend/components/InteractiveAvatar.tsx`

**현재 코드** (Line 98-114):
```typescript
const getVideoSrc = (step: number, part: number = 1): string => {
  switch (step) {
    case 1:
      return "/videos/guided-consultation/step-1-info.mp4";
    // ...
  }
};
```

**수정 후 코드** (예시):
```typescript
const InteractiveAvatar = () => {
  const { user } = useAuthStore();
  const [doctorAvatarId, setDoctorAvatarId] = useState<string | null>(null);
  const [isLoadingDoctor, setIsLoadingDoctor] = useState(true);

  // 환자의 담당의사 정보 로드
  useEffect(() => {
    const loadDoctorInfo = async () => {
      if (!user?.userId) return;

      try {
        setIsLoadingDoctor(true);

        // 1. 환자 정보 가져오기 (assigned_doctor_id 포함)
        const patientRecord = await getPatientByUserId(user.userId);

        if (patientRecord.assigned_doctor_id) {
          // 2. 의사 정보 가져오기 (assignedAvatarId 포함)
          const doctorInfo = await getDoctorInfo(patientRecord.assigned_doctor_id);

          setDoctorAvatarId(doctorInfo.assignedAvatarId || null);
        }
      } catch (error) {
        console.error('Failed to load doctor info:', error);
        setDoctorAvatarId(null); // 폴백: default 비디오 사용
      } finally {
        setIsLoadingDoctor(false);
      }
    };

    loadDoctorInfo();
  }, [user?.userId]);

  // 비디오 경로 생성 함수 (의사별)
  const getVideoSrc = (step: number, part: number = 1): string => {
    // 의사에게 아바타가 할당된 경우
    const basePath = doctorAvatarId
      ? `/videos/doctor-${doctorAvatarId}`
      : '/videos/default';

    switch (step) {
      case 1:
        return `${basePath}/step-1-info.mp4`;
      case 2:
        return `${basePath}/step-2-process-part${part}.mp4`;
      case 3:
        return `${basePath}/step-3-iol-part${part}.mp4`;
      case 4:
        return `${basePath}/step-4-recovery-part${part}.mp4`;
      case 5:
        return `${basePath}/step-5-complications.mp4`;
      default:
        return "";
    }
  };

  // 의사 정보 로딩 중이면 로딩 표시
  if (isLoadingDoctor) {
    return <div>담당의사 정보를 불러오는 중...</div>;
  }

  // 기존 컴포넌트 렌더링
  return (
    // ...
  );
};
```

#### 2. Backend API 추가 필요

**필요한 API 엔드포인트**:
```
GET /doctors/{doctorId}
```

**응답 예시**:
```json
{
  "userId": "34385d4c-5081-70fe-8634-fce45c74b155",
  "fullName": "김용규",
  "role": "doctor",
  "assignedAvatarId": "avatar-kim-yong-gyu",
  "hospital": "서울안과병원",
  "specialty": "백내장 전문의"
}
```

**구현 위치**:
- Backend: `backend/admin-service/handler.js` 또는 새로운 `doctor-service`
- Frontend API: `frontend/lib/api/doctorApi.ts` (신규 생성)

#### 3. 폴백 메커니즘

```typescript
// 비디오 로드 실패 시 폴백
const handleVideoError = () => {
  if (doctorAvatarId) {
    console.warn(`Doctor video not found, falling back to default`);
    setDoctorAvatarId(null); // default 비디오로 전환
  }
};

<video
  src={getVideoSrc(currentStep, currentPart)}
  onError={handleVideoError}
/>
```

---

## 데이터베이스 구조

### entangle-patients-prod 테이블

**핵심 필드**:
```
patient_number (PK)        # P20251025003
user_id                     # P20251025003 (환자 로그인용)
assigned_doctor_id          # 34385d4c-5081-70fe-8634-fce45c74b155
primary_doctor              # (deprecated, assigned_doctor_id 사용)
patient_name
birth_date
diagnosis
surgery_date
status
created_at
updated_at
```

**GSI 인덱스**:
- `UserIdIndex`: user_id로 환자 조회
- `AssignedDoctorIndex`: assigned_doctor_id로 의사의 환자 목록 조회
- `StatusIndex`: status로 환자 필터링
- `SurgeryDateIndex`: surgery_date로 수술 일정 조회

### entangle-users-prod 테이블

**핵심 필드**:
```
userId (PK)                 # 34385d4c-5081-70fe-8634-fce45c74b155
email
fullName                    # "김용규"
role                        # "doctor"
assignedAvatarId            # "avatar-kim-yong-gyu" (Phase 2에서 할당)
hospital                    # "서울안과병원"
specialty                   # "백내장 전문의"
phoneNumber
created_at
updated_at
```

---

## 구현 단계

### ✅ Phase 1: 기본 비디오 시스템 (완료)

- [x] 하드코딩된 비디오 경로 구현
- [x] 5단계 상담 플로우 구축
- [x] 멀티파트 비디오 지원 (step 2-4)
- [x] 비디오 진행률 추적
- [x] Q&A 기능

### 🔄 Phase 2: 의사별 맞춤형 비디오 (설계 완료, 구현 대기)

**준비 작업**:
1. [ ] Admin 페이지에서 의사에게 `assignedAvatarId` 할당 기능 추가
2. [ ] 의사별 비디오 파일 준비 (11개 × 의사 수)
3. [ ] `/videos/default/` 폴더에 기본 비디오 이동
4. [ ] `/videos/doctor-{avatarId}/` 폴더 구조 생성

**Backend 구현**:
1. [ ] `GET /doctors/{doctorId}` API 엔드포인트 추가
2. [ ] `frontend/lib/api/doctorApi.ts` 생성
3. [ ] `getDoctorInfo(doctorId)` 함수 구현

**Frontend 구현**:
1. [ ] InteractiveAvatar 컴포넌트 수정
   - [ ] 담당의사 정보 로드 로직 추가
   - [ ] `getVideoSrc()` 함수 수정 (의사별 경로)
   - [ ] 로딩 상태 처리
   - [ ] 에러 핸들링 및 폴백
2. [ ] 비디오 로드 실패 시 default 폴백 구현
3. [ ] 로딩 UI 개선

**테스트**:
1. [ ] 의사에게 아바타 ID 할당 테스트
2. [ ] 환자별 비디오 경로 확인
3. [ ] 폴백 메커니즘 테스트
4. [ ] 다중 의사 시나리오 테스트

---

## 테스트 계획

### Phase 1 테스트 (현재)

**시나리오 1: 모든 환자가 동일한 비디오 시청**
```
Given: 환자 P20251025003 로그인
When: /consultation 페이지 접속
Then: /videos/guided-consultation/step-1-info.mp4 재생
```

**예상 결과**: ✅ 정상 작동

---

### Phase 2 테스트 (향후)

**시나리오 1: 의사에게 아바타가 할당된 경우**
```
Given:
  - 환자 P20251025003
  - assigned_doctor_id = 34385d4c-5081-70fe-8634-fce45c74b155
  - 의사 김용규의 assignedAvatarId = "avatar-kim-yong-gyu"

When: /consultation 페이지 접속
Then: /videos/doctor-avatar-kim-yong-gyu/step-1-info.mp4 재생
```

**예상 결과**: 의사별 맞춤 비디오 재생

---

**시나리오 2: 의사에게 아바타가 없는 경우 (폴백)**
```
Given:
  - 환자 P20251025002
  - assigned_doctor_id = 34385d4c-5081-70fe-8634-fce45c74b155
  - 의사 김용규의 assignedAvatarId = null

When: /consultation 페이지 접속
Then: /videos/default/step-1-info.mp4 재생
```

**예상 결과**: 기본 비디오 재생

---

**시나리오 3: 비디오 파일이 없는 경우 (폴백)**
```
Given:
  - 환자 P20251025003
  - assigned_doctor_id = 34385d4c-5081-70fe-8634-fce45c74b155
  - 의사 김용규의 assignedAvatarId = "avatar-kim-yong-gyu"
  - /videos/doctor-avatar-kim-yong-gyu/ 폴더가 비어있음

When: /consultation 페이지 접속 시도
Then: 비디오 로드 에러 발생 → onError 핸들러 실행 → /videos/default/ 비디오로 폴백
```

**예상 결과**: 에러 처리 후 기본 비디오 재생

---

**시나리오 4: 다중 의사 시나리오**
```
Given:
  - 환자 A: assigned_doctor_id = 의사1, 의사1.assignedAvatarId = "avatar-doctor-1"
  - 환자 B: assigned_doctor_id = 의사2, 의사2.assignedAvatarId = "avatar-doctor-2"
  - 환자 C: assigned_doctor_id = 의사3, 의사3.assignedAvatarId = null

When: 각 환자가 /consultation 페이지 접속
Then:
  - 환자 A: /videos/doctor-avatar-doctor-1/ 비디오 재생
  - 환자 B: /videos/doctor-avatar-doctor-2/ 비디오 재생
  - 환자 C: /videos/default/ 비디오 재생
```

**예상 결과**: 각 환자가 담당의사별 비디오 시청

---

## 관련 파일

### Frontend
- `frontend/components/InteractiveAvatar.tsx` - 메인 비디오 컴포넌트
- `frontend/components/GuidedConsultation/stepData.ts` - 상담 단계 데이터
- `frontend/lib/api/patientApi.ts` - 환자 API
- `frontend/lib/api/doctorApi.ts` - (Phase 2) 의사 API (신규 생성 필요)

### Backend
- `backend/patient-service/handler.js` - 환자 정보 조회
- `backend/admin-service/handler.js` - 의사 정보 관리
- (Phase 2) `backend/doctor-service/` - 의사 전용 서비스 (선택사항)

### Database
- `entangle-patients-prod` - 환자 정보 (assigned_doctor_id)
- `entangle-users-prod` - 의사 정보 (assignedAvatarId)

---

## 참고사항

### 환자 등록 시 담당의사 자동 할당

**파일**: `frontend/app/doctor/patients/page.tsx:341`

```typescript
const patientData: patientApi.CreatePatientRequest = {
  fullName: newPatient.name,
  birthDate: formatDateForBackend(newPatient.birthDate),
  // ...
  assignedDoctorId: user!.userId,  // 환자 등록한 의사가 자동으로 담당의사
  // ...
};
```

**중요**:
- ✅ 환자 등록 시 `assignedDoctorId`는 **자동으로 설정**됩니다
- ✅ 환자 등록 폼에서 **주치의 필드는 UI에 표시되지 않음** (변경 불가)
- ✅ Backend에서 `assigned_doctor_id` 필드로 저장됩니다

---

## 버전 히스토리

| 버전 | 날짜 | 변경사항 |
|-----|------|---------|
| 1.0 | 2025-10-25 | Phase 1 구현 완료, Phase 2 설계 문서화 |
| 0.1 | 2025-10-19 | 초기 비디오 시스템 구현 |

---

**작성자**: Entangle Platform Team
**최종 업데이트**: 2025-10-25
