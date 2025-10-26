# 환자 인증 문제 상세 분석 보고서

**작성일**: 2025-10-26
**작성자**: Claude Code
**상태**: 근본 원인 파악 완료, 해결 방안 수립 중

---

## 📋 Executive Summary

환자 로그인 후 페이지 리로딩 시 로그아웃되는 문제와 의사 대시보드에서 환자 상담 기록 조회 시 CORS 에러가 발생하는 문제의 **근본 원인을 완전히 파악**했습니다.

두 문제 모두 **동일한 근본 원인**을 가지고 있습니다:
- 프로덕션 환경의 API Gateway가 **Cognito User Pool Authorizer만 사용**
- 환자는 **Custom JWT 토큰**을 사용하는데, Cognito Authorizer가 이를 거부
- API Gateway 레벨에서 401 응답 시 **CORS 헤더가 포함되지 않음**

---

## 🔍 문제 1: 환자 로그인 후 리로딩 시 로그아웃

### 증상
```
사용자: "환자로 로그인한다음 리로딩하면 로그아웃이 되고있어"

브라우저 콘솔:
- GET https://xrpuzj1b7g.execute-api.ap-northeast-2.amazonaws.com/prod/auth/profile
- Status: 401 Unauthorized
- [authStore] 401 error detected, logging out
```

### 현재 프로덕션 상태

#### API Gateway 설정
```json
{
  "rest_api_id": "xrpuzj1b7g",
  "endpoint": "/auth/profile",
  "method": "GET",
  "authorizationType": "COGNITO_USER_POOLS",
  "authorizerId": "tl812y"
}
```

#### Lambda 함수
```json
{
  "functionName": "entangle-auth-prod-getUserProfile",
  "handler": "src/handlers/getUserProfile.handler",
  "lastModified": "2025-10-25T11:21:55.000+0000",
  "environment": {
    "JWT_SECRET": "entangle-jwt-secret-key-2024-production-do-not-share",
    "COGNITO_USER_POOL_ID": "ap-northeast-2_pkcnyoUZl",
    "COGNITO_CLIENT_ID": "2qftebvqpsf9spe57tdkvfudaa"
  }
}
```

### 근본 원인 분석

1. **환자 인증 플로우**:
   ```
   환자 로그인 (patientNumber + birthdate)
   → auth-service/patientLogin
   → Custom JWT 토큰 발급 (jwt.sign)
   → 쿠키에 저장 (idToken, accessToken, refreshToken)
   ```

2. **페이지 리로딩 시 플로우**:
   ```
   프론트엔드 (checkAuth)
   → 쿠키에서 idToken 가져오기 ✅
   → GET /auth/profile (Authorization: Bearer {jwt_token})
   → API Gateway Cognito Authorizer 검증 시작
   → Cognito Authorizer: "이건 Cognito 토큰이 아니야!" ❌
   → 401 Unauthorized 응답 (CORS 헤더 없음)
   → 프론트엔드 로그아웃 처리
   ```

3. **왜 Lambda 함수가 실행되지 않는가?**:
   - API Gateway의 Authorizer는 **Lambda 함수 실행 전**에 동작
   - Cognito Authorizer가 토큰을 거부하면 **Lambda 함수는 절대 실행되지 않음**
   - Lambda 함수에 dual token verification 로직이 있어도 **도달할 수 없음**

### 로컬 코드 vs 프로덕션 코드 차이

#### 로컬 코드 (serverless.yml)
```yaml
getUserProfile:
  handler: src/handlers/getUserProfile.handler
  events:
    - http:
        path: auth/profile
        method: get
        cors:
          origin: '*'
          headers:
            - Content-Type
            - Authorization
        # No authorizer - handler verifies tokens directly ✅
```

#### 프로덕션 코드 (배포된 상태)
```yaml
getUserProfile:
  handler: src/handlers/getUserProfile.handler
  events:
    - http:
        path: auth/profile
        method: get
        cors:
          origin: '*'
        authorizer:
          type: COGNITO_USER_POOLS  # ❌ 여전히 Cognito만 허용
          authorizerId: tl812y
```

### 예상 원인
- **로컬 코드가 배포되지 않음**
- serverless.yml의 authorizer 제거가 **AWS에 반영되지 않음**
- 마지막 배포 시간: 2025-10-25 20:21 KST (어제)

---

## 🔍 문제 2: 의사 대시보드 환자 상담 기록 CORS 에러

### 증상
```
브라우저 콘솔:
Access to fetch at 'https://1j9df91t9h.execute-api.ap-northeast-2.amazonaws.com/prod/patients/P20251025003/guided-sessions'
from origin 'https://app.entanglecare.com' has been blocked by CORS policy:
No 'Access-Control-Allow-Origin' header is present on the requested resource.

Failed to load resource: net::ERR_FAILED
Failed to load session history: TypeError: Failed to fetch
```

### 현재 프로덕션 상태

#### API Gateway 설정
```json
{
  "rest_api_id": "1j9df91t9h",
  "endpoint": "/patients/{patientId}/guided-sessions",
  "resource_id": "lj42xv",
  "method": "GET",
  "authorizationType": "COGNITO_USER_POOLS",
  "authorizerId": "vszgml"
}
```

#### Authorizer 설정
```json
{
  "authorizerId": "vszgml",
  "name": "cognitoAuthorizer",
  "type": "COGNITO_USER_POOLS",
  "providerARNs": [
    "arn:aws:cognito-idp:ap-northeast-2:447053375857:userpool/ap-northeast-2_pkcnyoUZl"
  ]
}
```

#### Lambda 함수 목록
```
배포된 함수들 (2025-10-25 20:28 KST):
- entangle-consultation-service-prod-createGuidedSession
- entangle-consultation-service-prod-getGuidedSession
- entangle-consultation-service-prod-updateGuidedSession
- entangle-consultation-service-prod-endGuidedSession
- entangle-consultation-service-prod-getPatientGuidedSessions ✅
- entangle-consultation-service-prod-getDoctorGuidedSessions
- entangle-consultation-service-prod-saveVideoProgress
- entangle-consultation-service-prod-addQAToSession

누락된 함수:
- entangle-consultation-service-prod-customAuthorizer ❌ (존재하지 않음)
```

### 근본 원인 분석

1. **의사가 환자 상담 기록 조회 시 플로우**:
   ```
   의사 로그인 (email + password)
   → Cognito 토큰 발급 ✅
   → 의사 대시보드 접속
   → 환자 상세 페이지 (/doctor/patients/P20251025003)
   → loadSessionHistory(patientId) 호출
   → GET /patients/P20251025003/guided-sessions
   → API Gateway Cognito Authorizer 검증 ✅ (의사 토큰은 통과)
   → Lambda 함수 실행
   → 정상 응답
   ```

2. **문제: 환자 번호(P20251025003)와 실제 userId 불일치**:
   ```
   환자 정보:
   - patient_number: P20251025003 (의사가 생성한 번호)
   - patientNumber: 11111111 (로그인용)
   - userId: ??? (Cognito에 등록되지 않음, JWT 사용)

   guided-sessions DynamoDB 테이블:
   - patientId 필드가 userId를 참조
   - P20251025003는 patient-service의 patients 테이블에만 존재
   - consultation-service의 guided-sessions 테이블에는 userId로 저장됨
   ```

3. **왜 CORS 에러가 발생하는가?**:
   ```
   시나리오 1: 환자가 직접 /consultation 페이지에서 상담 진행
   → 환자 JWT 토큰으로 API 호출
   → API Gateway Cognito Authorizer가 JWT 거부 ❌
   → 401 Unauthorized (CORS 헤더 없음)
   → 브라우저 CORS 에러 표시

   시나리오 2: 의사가 환자 번호(P20251025003)로 조회
   → 의사 Cognito 토큰으로 API 호출
   → API Gateway Cognito Authorizer 통과 ✅
   → Lambda 함수에서 P20251025003로 DynamoDB 쿼리
   → userId가 아닌 patient_number로 쿼리 시도
   → sessions를 찾을 수 없음 (빈 배열 반환)
   ```

### API Gateway CORS 동작 원리

**정상 플로우 (Lambda 함수 실행)**:
```
1. OPTIONS 프리플라이트 → CORS 헤더 포함 응답 ✅
2. GET 요청 → Authorizer 통과 → Lambda 실행 → CORS 헤더 포함 응답 ✅
```

**문제 플로우 (Authorizer 거부)**:
```
1. OPTIONS 프리플라이트 → CORS 헤더 포함 응답 ✅
2. GET 요청 → Authorizer 거부 → Lambda 미실행 → CORS 헤더 없는 401 응답 ❌
```

**왜 Authorizer 401은 CORS 헤더가 없는가?**:
- API Gateway의 Authorizer는 **Lambda 함수 실행 전**에 동작
- Authorizer가 거부하면 **Gateway Response**가 반환됨
- serverless.yml의 `cors: true` 설정은 **Lambda 응답에만 적용**
- Authorizer 401 응답에 CORS 헤더를 포함하려면 **GatewayResponse 리소스 설정 필요**

### 로컬 코드 vs 프로덕션 코드 차이

#### 로컬 코드 (serverless.yml) - 새로 작성
```yaml
functions:
  # Custom authorizer for JWT and Cognito tokens
  customAuthorizer:
    handler: authorizer.handler
    environment:
      JWT_SECRET: ${env:JWT_SECRET, 'entangle-secret-key-prod-2025'}
      COGNITO_USER_POOL_ID: ${self:provider.environment.COGNITO_USER_POOL_ID}
      COGNITO_CLIENT_ID: ${self:provider.environment.COGNITO_CLIENT_ID}

  getPatientGuidedSessions:
    handler: handler.getPatientGuidedSessions
    events:
      - http:
          path: /patients/{patientId}/guided-sessions
          method: get
          cors:
            origin: '*'
            headers:
              - Content-Type
              - Authorization
          authorizer:
            name: customAuthorizer  # ✅ Custom authorizer 사용
            type: TOKEN
            identitySource: method.request.header.Authorization
            resultTtlInSeconds: 300
```

#### 프로덕션 코드 (배포된 상태)
```yaml
functions:
  # customAuthorizer 함수 없음 ❌

  getPatientGuidedSessions:
    handler: handler.getPatientGuidedSessions
    events:
      - http:
          path: /patients/{patientId}/guided-sessions
          method: get
          cors:
            origin: '*'
          authorizer:
            name: cognitoAuthorizer  # ❌ Cognito만 허용
            type: COGNITO_USER_POOLS
            arn: arn:aws:cognito-idp:ap-northeast-2:447053375857:userpool/ap-northeast-2_pkcnyoUZl
```

---

## 📊 문제 요약 테이블

| 구분 | 문제 1: 환자 리로딩 로그아웃 | 문제 2: 의사 대시보드 CORS |
|------|----------------------------|---------------------------|
| **엔드포인트** | GET /auth/profile | GET /patients/{id}/guided-sessions |
| **API Gateway** | xrpuzj1b7g | 1j9df91t9h |
| **현재 Authorizer** | COGNITO_USER_POOLS | COGNITO_USER_POOLS |
| **토큰 타입** | 환자 JWT | 환자 JWT (상담 세션) |
| **증상** | 401 Unauthorized → 로그아웃 | 401 Unauthorized → CORS 에러 |
| **근본 원인** | Cognito Authorizer가 JWT 거부 | Cognito Authorizer가 JWT 거부 |
| **Lambda 실행** | 아니오 (Authorizer 차단) | 아니오 (Authorizer 차단) |
| **로컬 수정 상태** | authorizer 제거 (handler에서 검증) | customAuthorizer 추가 |
| **배포 상태** | ❌ 미배포 | ❌ 미배포 |
| **마지막 배포** | 2025-10-25 20:21 KST | 2025-10-25 20:28 KST |

---

## 🎯 핵심 인사이트

### 1. API Gateway Authorizer 실행 순서
```
[클라이언트]
  ↓ HTTP 요청 (Authorization 헤더)
[API Gateway]
  ↓ Authorizer 검증 ← 여기서 실패하면 Lambda 미실행
[Lambda 함수]  ← 여기까지 도달 불가
  ↓ 응답
[클라이언트]
```

### 2. Dual Token Architecture 필요성
```
Cognito 토큰 사용자:
- 의사 (email/password 로그인)
- 관리자 (email/password 로그인)

Custom JWT 토큰 사용자:
- 환자 (patientNumber/birthdate 로그인)
- Cognito 계정 없음
- auth-service/patientLogin에서 JWT 발급
```

### 3. CORS 헤더 누락 이유
```
Lambda 응답 (정상):
{
  statusCode: 200,
  headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '...',
  },
  body: JSON.stringify(data)
}

Authorizer 거부 응답 (문제):
{
  statusCode: 401,
  headers: {},  // ❌ CORS 헤더 없음
  body: '{"message": "Unauthorized"}'
}
```

---

## 🔧 해결 방안 (다음 단계)

이제 **근본 원인을 완전히 파악**했으므로, 다음 섹션에서 상세한 해결 방안을 문서화하겠습니다.

### 필요한 변경사항

1. **auth-service**: getUserProfile authorizer 제거 (handler에서 dual verification)
2. **consultation-service**: customAuthorizer 추가 및 적용
3. **GatewayResponse 설정**: Authorizer 401 시 CORS 헤더 포함
4. **배포 전 검증**: 로컬 코드 테스트 및 환경 변수 확인

---

**다음 문서**: `PATIENT_AUTH_SOLUTION_2025-10-26.md` (해결 방안 상세)
