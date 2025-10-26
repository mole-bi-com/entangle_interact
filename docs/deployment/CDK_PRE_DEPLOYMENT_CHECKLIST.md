# CDK 배포 전 체크리스트

## ✅ 배포 전 필수 확인사항

### 1. 현재 프로덕션 상태 확인

- [x] 기존 Serverless Framework 서비스 작동 중
  - Auth Service: https://91653px313.execute-api.ap-northeast-2.amazonaws.com/dev
  - Patient Service: https://ia0woa3w88.execute-api.ap-northeast-2.amazonaws.com/dev
  - Consultation Service: https://u2muouxu05.execute-api.ap-northeast-2.amazonaws.com/dev
  - Admin Service: https://5ssf3kcvci.execute-api.ap-northeast-2.amazonaws.com/dev

- [x] 현재 사용 중인 리소스
  - Cognito User Pool: ap-northeast-2_hLtzisX43 (18 users)
  - DynamoDB: 11개 테이블 (entangle-users-dev 등)
  - S3: 13개+ 버킷

### 2. CDK 설정 확인

- [x] 리소스 이름 충돌 방지
  - 새 리소스: `entangle-v2-*`
  - 기존 리소스: `entangle-*`
  - ✅ 충돌 없음

- [x] 환경 설정
  ```typescript
  projectName: 'entangle-v2'
  stage: 'dev'
  region: 'ap-northeast-2'
  ```

- [x] 스택 구성
  - ✅ Auth Stack (Cognito)
  - ✅ Database Stack (DynamoDB 8 tables)
  - ✅ Storage Stack (S3)
  - ✅ Email Stack (SES)
  - ⏸️  API Stack (일시 비활성화)

### 3. 비용 영향 분석

**배포할 리소스:**
- Cognito User Pool: 1개 (신규)
- DynamoDB Tables: 8개 (PAY_PER_REQUEST)
- S3 Bucket: 1개
- SES Domain Identity: 1개

**예상 추가 비용 (병행 운영 중):**
- DynamoDB: ~$5/month (거의 사용 안함)
- S3: ~$1/month
- Cognito: Free tier
- **총 예상**: ~$6/month 추가 (기간: 2-4주)

### 4. 백업 계획

- [ ] DynamoDB 테이블 백업 필요 여부 확인
- [ ] Cognito 사용자 목록 export 필요 여부 확인
- [ ] S3 파일 백업 필요 여부 확인

**현재 상태:** 병행 배포이므로 기존 리소스는 그대로 유지

### 5. 롤백 계획

**배포 실패 시:**
```bash
# CDK 스택 삭제
cd infrastructure/cdk
./scripts/destroy.sh dev
```

**영향:**
- ✅ 기존 시스템 계속 작동
- ✅ 사용자 영향 없음
- ✅ 데이터 손실 없음

### 6. 배포 순서

```
1. CDK Bootstrap (1회만)
   ↓
2. Auth Stack (Cognito)
   ↓
3. Database Stack (DynamoDB)
   ↓
4. Storage Stack (S3)
   ↓
5. Email Stack (SES)
```

### 7. AWS 계정 확인

- [ ] AWS CLI 설정 확인
- [ ] IAM 권한 확인 (AdministratorAccess 또는 필요 권한)
- [ ] Region 확인: ap-northeast-2

### 8. 배포 후 확인사항

- [ ] Cognito User Pool 생성 확인
- [ ] DynamoDB 테이블 8개 생성 확인
- [ ] S3 버킷 생성 확인
- [ ] SES Domain Identity 생성 확인
- [ ] CloudFormation 스택 상태 확인
- [ ] 출력값(Outputs) 저장

---

## 📝 검토 결과

### ✅ 안전성 평가

| 항목 | 평가 | 이유 |
|------|------|------|
| 데이터 손실 위험 | 🟢 없음 | 기존 리소스 그대로 유지 |
| 서비스 중단 위험 | 🟢 없음 | 병행 배포 |
| 비용 증가 | 🟡 낮음 | 임시 병행 운영 |
| 롤백 가능성 | 🟢 높음 | 언제든 CDK 스택 삭제 가능 |

### ⚠️ 주의사항

1. **Cognito User Pool 새로 생성됨**
   - 기존 사용자 마이그레이션 필요
   - 새 Pool ID와 Client ID 발급됨

2. **DynamoDB 테이블 비어있음**
   - 데이터 마이그레이션 별도 필요
   - Phase 2에서 진행 예정

3. **SES Domain Verification 필요**
   - DNS 레코드 추가 작업 필요
   - DKIM 토큰 확인 및 설정

### 🎯 배포 권장사항

**권장**: ✅ 배포 진행
**이유**:
- 기존 시스템에 영향 없음
- 롤백 가능
- 비용 영향 미미
- 병행 테스트 가능

**조건**:
- AWS 계정 권한 확인 완료 후
- 비용 승인 후
- 백업 필요 없음 (병행 배포)

---

## 📅 다음 단계 (배포 후)

1. **즉시**: 출력값 저장
   - Cognito User Pool ID
   - Cognito Client ID
   - DynamoDB 테이블 이름
   - S3 버킷 이름

2. **1일 내**: 리소스 접근 테스트
   - Cognito에 테스트 사용자 생성
   - DynamoDB에 테스트 데이터 입력
   - S3에 테스트 파일 업로드

3. **1주 내**: 데이터 마이그레이션 계획
   - 기존 DynamoDB → 신규 DynamoDB
   - 기존 Cognito → 신규 Cognito

---

**검토 완료일**: 2025-10-19
**검토자**: Claude Code
**배포 승인**: ⏳ 대기 중
