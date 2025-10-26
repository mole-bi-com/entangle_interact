> **ARCHIVED**: 2025-10-19 - Code cleanup analysis report, moved to archive for reference

# 코드 정리 리포트

**작성일**: 2025-10-19
**검토자**: Claude Code

---

## 🎯 검토 목적

프로젝트에 섞여 있는 사용하지 않는 코드, 중복 파일, 백업 파일 등을 식별하여 코드베이스를 정리합니다.

---

## 📋 발견 사항 요약

### 🔴 즉시 제거 권장 (High Priority)

#### 1. 백업 파일
- `frontend/components/GuidedConsultation/GuidedConsultationTabView.backup.tsx` **(제거 권장)**
  - 현재 GuidedConsultationTabView.tsx가 사용 중
  - 백업 파일로 더 이상 필요 없음

#### 2. 테스트 결과물 (4.2MB)
- `frontend/test-results/` 전체 디렉토리 **(제거 권장)**
  - 크기: 4.2MB
  - Playwright 테스트 결과 및 스크린샷 포함
  - .gitignore에 포함되어야 하지만 커밋되어 있음
  - 개발에 불필요한 임시 파일들

#### 3. 빌드 출력물
- `backend/patient-service/.build/` **(제거 권장)**
  - 크기: 256KB
  - TypeScript 빌드 결과물
  - .gitignore에 포함되어야 함

#### 4. 프론트엔드 문서 파일들 (docs로 이동 권장)
- `frontend/CLAUDE.md` **(이동 권장 → docs/implementation/)**
  - GuidedConsultation 컴포넌트 아키텍처 문서
  - 프론트엔드 폴더보다 docs에 있어야 함

- `frontend/TEST_REPORT_CONSULTATION_TRACKING.md` **(이동 권장 → docs/archive/)**
  - 상담 추적 테스트 리포트
  - 이미 완료된 기능의 테스트 문서

- `frontend/VIDEO_CONSULTATION_IMPLEMENTATION.md` **(중복, 제거 권장)**
  - 이미 `docs/implementation/IMPLEMENTATION_SUMMARY_VIDEO_SYSTEM.md` 존재
  - 중복 문서

- `frontend/TESTING_GUIDE_VIDEO_SYSTEM.md` **(이동 권장 → docs/developer/)**
  - 비디오 시스템 테스트 가이드

### 🟡 검토 필요 (Medium Priority)

#### 5. patient-login 페이지 중복 여부
- `frontend/app/patient-login/page.tsx` 및 `PatientLoginForm.tsx`
- `frontend/app/login/page.tsx` 와 기능 중복 가능성
- **검토 필요**:
  - patient-login이 별도로 필요한지 확인
  - 일반 login 페이지와 통합 가능한지 검토

#### 6. 사용하지 않는 컴포넌트들

**GuidedConsultation 관련:**
- `frontend/components/GuidedConsultation/GuidedConsultationTabViewVideo.tsx` **(사용 여부 확인 필요)**
  - README.md에만 언급됨
  - 실제 코드에서 import되지 않음
  - 제거 전 확인 필요

- `frontend/components/GuidedConsultation/MobileOptimizedLayout.tsx` **(사용 여부 확인 필요)**
  - MobileOptimizedLayout.tsx 자체에서만 GuidedConsultation import
  - 실제 앱에서 사용되지 않는 것으로 보임
  - 제거 전 확인 필요

#### 7. 주석 처리된 HeyGen SDK 관련 코드
- `frontend/components/logic/` 폴더의 여러 훅들
  - `useStreamingAvatarSession.ts`
  - `useTextChat.ts` (일부 사용 중)
  - `useVoiceChat.ts`
  - `context.tsx`
  - 기타 훅들

**현재 상태:**
- `InteractiveAvatar.tsx`에서 대부분 주석 처리됨
- HeyGen SDK 통합이 보류된 상태
- "pure video implementation"으로 전환

**권장 사항:**
- HeyGen SDK 통합 계획이 없다면 제거
- 향후 사용 예정이라면 유지하되 주석에 명확한 표시 추가

### 🟢 보존 (Low Priority / 정상)

#### 8. mockDatabase 코드
- 테스트 파일에만 존재 (`__tests__/stores/mockDatabase.test.ts`, `authStore.test.ts`)
- 실제 앱 코드에는 없음
- **문제 없음 - 보존**

#### 9. GuidedConsultation 컴포넌트
- `GuidedConsultation.tsx` - InteractiveAvatar에서 사용 중
- `GuidedConsultationTabView.tsx` - InteractiveAvatar에서 사용 중
- **정상 - 보존**

---

## 🗑️ 제거 권장 파일 목록

### 즉시 제거 가능

```bash
# 백업 파일
frontend/components/GuidedConsultation/GuidedConsultationTabView.backup.tsx

# 테스트 결과물 (4.2MB)
frontend/test-results/

# 빌드 출력물
backend/patient-service/.build/

# 중복 문서
frontend/VIDEO_CONSULTATION_IMPLEMENTATION.md
```

### 이동 권장

```bash
# docs로 이동
frontend/CLAUDE.md → docs/implementation/FRONTEND_GUIDED_CONSULTATION_ARCHITECTURE.md
frontend/TESTING_GUIDE_VIDEO_SYSTEM.md → docs/developer/VIDEO_SYSTEM_TESTING_GUIDE.md

# docs/archive로 이동
frontend/TEST_REPORT_CONSULTATION_TRACKING.md → docs/archive/TEST_REPORT_CONSULTATION_TRACKING_20251019.md
```

### 사용 여부 확인 후 제거

```bash
# 사용되지 않는 것으로 보이지만 확인 필요
frontend/components/GuidedConsultation/GuidedConsultationTabViewVideo.tsx
frontend/components/GuidedConsultation/MobileOptimizedLayout.tsx

# patient-login 페이지 중복 여부 확인
frontend/app/patient-login/page.tsx
frontend/app/patient-login/PatientLoginForm.tsx
```

---

## 📊 용량 절감 예상

| 항목 | 크기 | 비고 |
|------|------|------|
| test-results/ | 4.2MB | 테스트 결과물 |
| .build/ | 256KB | 빌드 출력물 |
| 백업 파일들 | ~50KB | 추정 |
| **총합** | **~4.5MB** | Git 히스토리에서 완전 제거 시 |

---

## 🔧 .gitignore 업데이트 권장

현재 .gitignore에 있지만 커밋된 파일들:

```gitignore
# 추가 필요한 패턴들
.build/
test-results/
tsconfig.tsbuildinfo

# 이미 있지만 재확인
*.backup.*
*.backup.tsx
*.backup.ts
```

---

## ⚠️ 주의사항

### HeyGen SDK 관련 코드
`frontend/components/logic/` 폴더의 훅들은 현재 주석 처리되어 있지만:

**보존 권장 상황:**
- HeyGen 통합을 향후 재개할 계획이 있는 경우
- SDK 업그레이드나 재통합 시 참고 코드로 필요한 경우

**제거 권장 상황:**
- 완전히 video-only 시스템으로 전환 확정
- HeyGen SDK 사용 계획이 없는 경우

### patient-login 페이지
- 일반 login과 기능적으로 동일해 보임
- 제거 전 비즈니스 로직 확인 필요
- URL 라우팅 의존성 확인 필요

---

## 📝 실행 단계 제안

### Phase 1: 안전한 제거 (즉시 가능)
```bash
# 1. 백업 파일 제거
rm frontend/components/GuidedConsultation/GuidedConsultationTabView.backup.tsx

# 2. 테스트 결과 제거
rm -rf frontend/test-results/

# 3. 빌드 출력물 제거
rm -rf backend/patient-service/.build/

# 4. 중복 문서 제거
rm frontend/VIDEO_CONSULTATION_IMPLEMENTATION.md
```

### Phase 2: 문서 이동
```bash
# 문서 이동 및 아카이브
mv frontend/CLAUDE.md docs/implementation/FRONTEND_GUIDED_CONSULTATION_ARCHITECTURE.md
mv frontend/TESTING_GUIDE_VIDEO_SYSTEM.md docs/developer/VIDEO_SYSTEM_TESTING_GUIDE.md
mv frontend/TEST_REPORT_CONSULTATION_TRACKING.md docs/archive/TEST_REPORT_CONSULTATION_TRACKING_20251019.md

# 아카이브 노트 추가
# (각 파일 상단에 > **ARCHIVED**: 2025-10-19 - ... 추가)
```

### Phase 3: 확인 후 제거 (신중)
```bash
# 1. 사용 여부 확인
grep -r "GuidedConsultationTabViewVideo" frontend/ --exclude-dir=node_modules
grep -r "MobileOptimizedLayout" frontend/ --exclude-dir=node_modules

# 2. 사용되지 않으면 제거
# rm frontend/components/GuidedConsultation/GuidedConsultationTabViewVideo.tsx
# rm frontend/components/GuidedConsultation/MobileOptimizedLayout.tsx

# 3. patient-login 확인 후 처리 결정
```

### Phase 4: .gitignore 업데이트
```bash
# .gitignore에 추가
echo ".build/" >> .gitignore
echo "test-results/" >> .gitignore
echo "tsconfig.tsbuildinfo" >> .gitignore
```

---

## 🎯 결론

### 요약
- **즉시 제거 가능**: 7개 파일/폴더 (~4.5MB)
- **이동 권장**: 3개 문서 파일
- **확인 필요**: 4개 컴포넌트/페이지
- **HeyGen 코드**: 비즈니스 의사결정 필요

### 다음 단계
1. Phase 1 실행 (안전한 제거)
2. Phase 2 실행 (문서 정리)
3. patient-login 및 미사용 컴포넌트 사용 여부 확인
4. HeyGen SDK 코드 보존/제거 의사결정
5. .gitignore 업데이트 및 커밋

---

**마지막 업데이트**: 2025-10-19
**다음 리뷰**: 정리 완료 후
