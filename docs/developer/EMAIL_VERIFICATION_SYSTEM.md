# 이메일 인증 시스템 구현 가이드

## 개요

의사 회원가입 시 이메일 인증번호 시스템을 통해 사용자의 이메일 주소를 검증합니다.

## 시스템 아키텍처

### 인증 플로우

```
1. 사용자 회원가입 폼 작성
   ↓
2. POST /auth/register → 6자리 인증번호 이메일 발송
   ↓
3. 회원가입 데이터를 sessionStorage에 저장
   ↓
4. /verify-email 페이지로 리다이렉트
   ↓
5. 사용자가 6자리 인증번호 입력
   ↓
6. POST /auth/verify-email → 인증번호 검증 및 회원가입 완료
   ↓
7. 관리자 승인 대기 (status: 'pending')
```

## 백엔드 구성

### 1. DynamoDB 테이블

**email-verification-tokens**
```
- hash_key: email (이메일 주소)
- GSI: token-index (인증번호로 조회)
- TTL: expiresAt (30분 후 자동 삭제)

Attributes:
- email: string
- code: string (6자리 숫자)
- fullName: string
- expiresAt: number (Unix timestamp)
- createdAt: string (ISO timestamp)
- verified: boolean
- attempts: number (최대 5회)
```

### 2. AWS SES 설정

**도메인 인증**
- 도메인: entanglecare.com
- 발송 주소: no-reply@entanglecare.com
- DKIM 인증 활성화
- Configuration Set: 전송 통계 추적

**Terraform 리소스**
```hcl
# infrastructure/terraform/ses.tf
- aws_ses_domain_identity
- aws_ses_domain_dkim
- aws_ses_email_identity
- aws_ses_configuration_set
```

### 3. 이메일 템플릿

**위치**: `backend/auth-service/templates/`

**email-verification.html**
- 반응형 HTML 이메일
- 6자리 인증번호 강조 표시
- 30분 유효기간 안내
- Entangle 브랜딩

**email-verification.txt**
- Plain text 버전
- HTML 미지원 이메일 클라이언트 대응

### 4. Lambda 함수

#### 4.1 회원가입 요청 (register)
**Endpoint**: `POST /auth/register`

**Request Body**:
```json
{
  "email": "doctor@example.com",
  "password": "password123",
  "fullName": "홍길동",
  "phoneNumber": "010-1234-5678",
  "role": "doctor",
  "licenseNumber": "12345",
  "hospital": "서울대학교병원",
  "specialty": "백내장 수술 전문의"
}
```

**Response**:
```json
{
  "success": true,
  "message": "인증번호가 이메일로 전송되었습니다.",
  "email": "doctor@example.com"
}
```

**처리 과정**:
1. 이메일 중복 체크
2. 6자리 인증번호 생성 (100000-999999)
3. DynamoDB에 인증번호 저장 (30분 유효)
4. SES로 인증 이메일 발송

#### 4.2 이메일 인증 (verifyEmail)
**Endpoint**: `POST /auth/verify-email`

**Request Body**:
```json
{
  "email": "doctor@example.com",
  "code": "123456",
  "password": "password123",
  "fullName": "홍길동",
  "phoneNumber": "010-1234-5678",
  "role": "doctor",
  "licenseNumber": "12345",
  "hospital": "서울대학교병원",
  "specialty": "백내장 수술 전문의"
}
```

**Response**:
```json
{
  "success": true,
  "message": "이메일 인증 및 회원가입이 완료되었습니다.",
  "user": { ... },
  "token": "jwt-token"
}
```

**검증 로직**:
1. DynamoDB에서 인증번호 조회
2. 이미 인증 완료 여부 확인
3. 만료 시간 확인 (30분)
4. 시도 횟수 확인 (최대 5회)
5. 인증번호 일치 여부 확인
6. 인증 성공 시 사용자 등록 (status: 'pending')

#### 4.3 인증번호 재전송 (resendVerification)
**Endpoint**: `POST /auth/resend-verification`

**Request Body**:
```json
{
  "email": "doctor@example.com",
  "fullName": "홍길동"
}
```

**Response**:
```json
{
  "success": true,
  "message": "인증번호가 재전송되었습니다."
}
```

### 5. 환경 변수

**serverless.yml**:
```yaml
environment:
  VERIFICATION_TOKENS_TABLE: entangle-email-verification-tokens-${stage}
  FROM_EMAIL: no-reply@entanglecare.com
  AWS_REGION: ap-northeast-2
```

## 프론트엔드 구성

### 1. 회원가입 페이지 수정

**파일**: `frontend/app/signup/page.tsx`

**변경사항**:
```typescript
// 기존: signup() 호출 후 즉시 로그인
await signup(signupData);
router.push('/doctor/dashboard');

// 변경: 인증번호 발송 후 인증 페이지로 이동
const response = await fetch('/auth/register', {
  method: 'POST',
  body: JSON.stringify(signupData)
});
sessionStorage.setItem('pendingRegistration', JSON.stringify(signupData));
router.push(`/verify-email?email=${email}&fullName=${fullName}`);
```

### 2. 이메일 인증 페이지

**파일**: `frontend/app/verify-email/page.tsx`

**기능**:
- 6자리 인증번호 입력 UI (자동 포커스 이동)
- 30분 카운트다운 타이머
- 붙여넣기 지원
- 인증번호 재전송 (만료 후)
- 인증 완료 후 로그인 페이지로 이동

**UI 특징**:
- 6개의 개별 입력 필드
- 숫자만 입력 가능
- 자동 포커스 이동
- 백스페이스 지원
- 실시간 타이머 표시

## 배포 절차

### 1. Terraform 적용

```bash
cd infrastructure/terraform
terraform init
terraform plan
terraform apply
```

**중요**: Terraform 출력에서 DNS 레코드 값을 확인하고 도메인에 설정해야 합니다.

**DNS 레코드**:
```
# SES 도메인 인증 (TXT 레코드)
_amazonses.entanglecare.com → "verification-token"

# DKIM 인증 (CNAME 레코드 3개)
token1._domainkey.entanglecare.com → token1.dkim.amazonses.com
token2._domainkey.entanglecare.com → token2.dkim.amazonses.com
token3._domainkey.entanglecare.com → token3.dkim.amazonses.com
```

### 2. SES 샌드박스 해제 (프로덕션)

AWS SES는 기본적으로 샌드박스 모드입니다. 프로덕션에서는 해제가 필요합니다.

**AWS Console에서**:
1. SES Console → Account Dashboard
2. "Request production access" 클릭
3. 사용 사례 설명 작성
4. 승인 대기 (보통 24시간 이내)

**샌드박스 모드 제한**:
- 검증된 이메일 주소로만 발송 가능
- 일일 발송 제한: 200통
- 초당 발송 제한: 1통/초

### 3. Backend 배포

```bash
cd backend/auth-service
npm install
serverless deploy --stage dev
```

### 4. 환경 변수 설정

**.env (개발)**:
```bash
NEXT_PUBLIC_API_URL=http://localhost:3000/dev
```

**AWS Amplify (프로덕션)**:
```bash
NEXT_PUBLIC_API_URL=https://api-id.execute-api.ap-northeast-2.amazonaws.com/prod
```

## 테스트

### 로컬 테스트

**1. 샌드박스 모드에서 테스트**:
```bash
# AWS Console → SES → Verified identities
# 테스트용 이메일 주소 추가
```

**2. 인증번호 확인**:
```bash
# CloudWatch Logs에서 확인
# Log Group: /aws/lambda/entangle-auth-dev-register
# 로그에서 인증번호 출력 확인
```

### 프로덕션 테스트

```bash
# 1. 회원가입 요청
curl -X POST https://api.entanglecare.com/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test1234",
    "fullName": "테스트",
    "phoneNumber": "010-1234-5678",
    "role": "doctor",
    "licenseNumber": "12345",
    "hospital": "테스트병원"
  }'

# 2. 이메일에서 인증번호 확인

# 3. 이메일 인증
curl -X POST https://api.entanglecare.com/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "code": "123456",
    "password": "test1234",
    "fullName": "테스트",
    ...
  }'
```

## 보안 고려사항

### 1. 인증번호 보안
- 6자리 숫자 (100만 가지 조합)
- 30분 유효기간
- 최대 5회 시도 제한
- 인증 완료 후 재사용 불가

### 2. 이메일 발송 제한
- Rate limiting 적용 필요
- 동일 이메일로 1분에 1회 제한 권장

### 3. DDoS 방어
- API Gateway throttling 설정
- CloudFront 사용 권장

## 모니터링

### CloudWatch 메트릭

**SES 메트릭**:
- Sends: 발송 수
- Bounces: 반송률
- Complaints: 스팸 신고율
- Delivery Rate: 전달률

**Lambda 메트릭**:
- Invocations: 호출 수
- Errors: 오류 수
- Duration: 실행 시간

### 알람 설정

```hcl
resource "aws_cloudwatch_metric_alarm" "ses_bounce_rate" {
  alarm_name          = "ses-high-bounce-rate"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "1"
  metric_name         = "Reputation.BounceRate"
  namespace           = "AWS/SES"
  period              = "300"
  statistic           = "Average"
  threshold           = "0.05"  # 5%
}
```

## 트러블슈팅

### 문제: 이메일이 발송되지 않음

**확인 사항**:
1. SES 도메인 인증 상태 확인
2. DKIM 설정 확인
3. Lambda IAM 권한 확인 (ses:SendEmail)
4. CloudWatch Logs에서 에러 확인

### 문제: 인증번호가 일치하지 않음

**확인 사항**:
1. DynamoDB에 인증번호가 저장되었는지 확인
2. 만료 시간 확인
3. 대소문자 구분 (숫자만 사용하므로 해당 없음)

### 문제: 이메일이 스팸으로 분류됨

**해결 방법**:
1. SPF, DKIM, DMARC 레코드 설정
2. 이메일 내용 개선
3. Unsubscribe 링크 추가 (선택)

## 다음 단계

### 개선 사항

1. **SMS 인증 추가** (선택)
   - AWS SNS 사용
   - 이메일 + SMS 이중 인증

2. **소셜 로그인** (선택)
   - Google OAuth
   - Kakao OAuth

3. **이메일 템플릿 관리**
   - 다국어 지원
   - 템플릿 버전 관리

4. **인증 통계**
   - 인증 성공률 추적
   - 평균 인증 시간 측정

---

**작성일**: 2024-10-19
**작성자**: Entangle Platform Team
**버전**: 1.0.0
