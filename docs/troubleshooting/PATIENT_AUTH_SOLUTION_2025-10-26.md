# 환자 인증 문제 해결 방안

**작성일**: 2025-10-26
**관련 문서**: [PATIENT_AUTH_ANALYSIS_2025-10-26.md](./PATIENT_AUTH_ANALYSIS_2025-10-26.md)
**상태**: 해결 방안 수립 완료, 배포 대기

---

## 📋 문제 요약

두 가지 문제가 발생하고 있으며, **동일한 근본 원인**을 가지고 있습니다:

1. **환자 로그인 후 페이지 리로딩 시 로그아웃**
   - 현상: `/auth/profile` API 호출 시 401 Unauthorized
   - 원인: Cognito Authorizer가 환자 JWT 토큰 거부

2. **의사 대시보드에서 환자 상담 기록 CORS 에러**
   - 현상: `/patients/{id}/guided-sessions` API 호출 시 CORS 에러
   - 원인: Cognito Authorizer가 환자 JWT 토큰 거부 → CORS 헤더 없는 401 응답

**근본 원인**: API Gateway가 Cognito User Pool Authorizer만 사용하여 Custom JWT 토큰을 거부

---

## 🎯 해결 전략

### 전략 1: auth-service - Authorizer 제거 방식 ✅ (권장)

**장점**:
- Lambda 함수 내에서 dual token verification 구현
- Authorizer 통과 실패 시에도 Lambda가 실행되어 적절한 CORS 헤더 포함 가능
- 더 세밀한 에러 처리 가능

**단점**:
- 모든 요청이 Lambda로 전달됨 (인증 실패 요청도 포함)
- Lambda 실행 비용 약간 증가 (무시할 수 있는 수준)

### 전략 2: consultation-service - Custom Authorizer 방식 ✅ (권장)

**장점**:
- API Gateway 레벨에서 인증 처리
- 여러 엔드포인트에서 재사용 가능
- Authorizer 캐시 활용 (TTL 300초)

**단점**:
- Authorizer 401 시 CORS 헤더 누락 문제 → GatewayResponse로 해결 필요

---

## 🔧 Solution 1: auth-service 수정

### 1.1 serverless.yml 수정 (이미 완료)

**현재 로컬 코드**:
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
            - X-Amz-Date
            - Authorization
            - X-Api-Key
            - X-Amz-Security-Token
            - X-Amz-User-Agent
        # No authorizer - handler verifies tokens directly (supports both Cognito and Patient JWT)
```

**변경 사항**:
- Cognito Authorizer 제거
- 주석으로 의도 명시

### 1.2 Handler 코드 수정 (이미 완료)

**파일**: `backend/auth-service/src/handlers/getUserProfile.ts`

**주요 로직**:
```typescript
export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    // Get token from Authorization header
    const token = event.headers.Authorization?.replace('Bearer ', '') ||
                  event.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return errorResponse('No token provided', 401);
    }

    let userId: string;

    // Try to verify as Cognito token first
    try {
      const payload = await cognitoVerifier.verify(token);
      userId = payload.sub;
      console.log('[getUserProfile] Cognito token verified, userId:', userId);
    } catch (cognitoError) {
      // If Cognito verification fails, try custom JWT (for patients)
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        userId = decoded.userId;
        console.log('[getUserProfile] JWT token verified, userId:', userId);
      } catch (jwtError) {
        console.error('[getUserProfile] Token verification failed:', jwtError);
        return errorResponse('Invalid token', 401);
      }
    }

    // Get user from DynamoDB
    const user = await userService.getUserById(userId);
    if (!user) {
      return errorResponse('User not found', 404);
    }

    const { isActive, ...userProfile } = user;
    return successResponse(userProfile);
  } catch (error: any) {
    console.error('Get profile error:', error);
    return errorResponse(error.message || 'Failed to get profile', 500);
  }
};
```

**핵심 기능**:
1. Authorization 헤더에서 토큰 추출
2. Cognito 토큰 검증 시도 (의사/관리자)
3. 실패 시 JWT 토큰 검증 시도 (환자)
4. DynamoDB에서 사용자 정보 조회
5. CORS 헤더 포함된 응답 반환

### 1.3 배포 전 확인사항

#### 환경 변수 확인
```bash
# 로컬 환경
export JWT_SECRET="entangle-secret-key-prod-2025"
export COGNITO_USER_POOL_ID="ap-northeast-2_pkcnyoUZl"
export COGNITO_CLIENT_ID="2qftebvqpsf9spe57tdkvfudaa"

# serverless.yml에서 사용
provider:
  environment:
    JWT_SECRET: ${env:JWT_SECRET}
    COGNITO_USER_POOL_ID: ${env:COGNITO_USER_POOL_ID}
    COGNITO_CLIENT_ID: ${env:COGNITO_CLIENT_ID}
```

#### 의존성 확인
```json
{
  "dependencies": {
    "aws-jwt-verify": "^5.1.1",  // Cognito 토큰 검증
    "jsonwebtoken": "^9.0.2"      // JWT 토큰 검증
  }
}
```

---

## 🔧 Solution 2: consultation-service 수정

### 2.1 Custom Authorizer 추가 (이미 완료)

**파일**: `backend/consultation-service/authorizer.js` (신규 생성)

**주요 로직**:
```javascript
const { CognitoJwtVerifier } = require('aws-jwt-verify');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'entangle-secret-key-prod-2025';
const USER_POOL_ID = process.env.COGNITO_USER_POOL_ID;
const CLIENT_ID = process.env.COGNITO_CLIENT_ID;

// Create Cognito verifier
const cognitoVerifier = CognitoJwtVerifier.create({
  userPoolId: USER_POOL_ID,
  tokenUse: 'id',
  clientId: CLIENT_ID,
});

module.exports.handler = async (event) => {
  const token = event.authorizationToken?.replace('Bearer ', '');

  if (!token) {
    throw new Error('Unauthorized');
  }

  try {
    // Try Cognito verification first
    const payload = await cognitoVerifier.verify(token);
    return generatePolicy(payload.sub, 'Allow', event.methodArn, {
      userId: payload.sub,
      email: payload.email,
      role: payload['custom:role'] || 'doctor'
    });
  } catch (cognitoError) {
    // Fallback to JWT verification (for patients)
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      return generatePolicy(decoded.userId, 'Allow', event.methodArn, {
        userId: decoded.userId,
        email: decoded.email || '',
        role: decoded.role || 'patient'
      });
    } catch (jwtError) {
      console.error('[Authorizer] Token verification failed:', jwtError);
      throw new Error('Unauthorized');
    }
  }
};

function generatePolicy(principalId, effect, resource, context) {
  return {
    principalId,
    policyDocument: {
      Version: '2012-10-17',
      Statement: [{
        Action: 'execute-api:Invoke',
        Effect: effect,
        Resource: resource
      }]
    },
    context  // userId, email, role이 Lambda context에 전달됨
  };
}
```

### 2.2 serverless.yml 수정 (이미 완료)

**변경 사항**:
```yaml
functions:
  # 1. Custom Authorizer 함수 추가
  customAuthorizer:
    handler: authorizer.handler
    environment:
      JWT_SECRET: ${env:JWT_SECRET, 'entangle-secret-key-prod-2025'}
      COGNITO_USER_POOL_ID: ${self:provider.environment.COGNITO_USER_POOL_ID}
      COGNITO_CLIENT_ID: ${self:provider.environment.COGNITO_CLIENT_ID}

  # 2. getPatientGuidedSessions의 authorizer 변경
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
              - X-Amz-Date
              - X-Api-Key
              - X-Amz-Security-Token
            allowCredentials: false
          authorizer:
            name: customAuthorizer  # ✅ Cognito → Custom Authorizer 변경
            type: TOKEN
            identitySource: method.request.header.Authorization
            resultTtlInSeconds: 300
```

### 2.3 Handler 코드 수정 (이미 완료)

**파일**: `backend/consultation-service/handler.js`

**변경 사항**:
```javascript
// Before (Cognito authorizer context 사용)
const claims = event.requestContext.authorizer.claims;
const userId = claims.sub;
const email = claims.email;
const actualRole = await getUserRole(userId);

// After (Custom authorizer context 사용)
const authorizer = event.requestContext.authorizer || {};
const userId = authorizer.principalId || authorizer.userId;
const email = authorizer.email || '';
const role = authorizer.role || '';
```

**주요 변경점**:
1. Cognito `claims` → Custom authorizer `context` 사용
2. DynamoDB에서 role 조회 제거 (authorizer에서 이미 전달)
3. 권한 검증 로직 간소화

### 2.4 package.json 수정 (이미 완료)

```json
{
  "dependencies": {
    "@aws-sdk/client-dynamodb": "^3.917.0",
    "@aws-sdk/client-s3": "^3.917.0",
    "@aws-sdk/lib-dynamodb": "^3.917.0",
    "aws-jwt-verify": "^5.1.1",  // ✅ 추가
    "aws-sdk": "^2.1691.0",
    "jsonwebtoken": "^9.0.2",
    "uuid": "^10.0.0"
  }
}
```

### 2.5 GatewayResponse 설정 추가 (선택사항)

**목적**: Authorizer 401 응답에도 CORS 헤더 포함

**serverless.yml에 추가**:
```yaml
resources:
  Resources:
    # Gateway Response for Unauthorized (401)
    GatewayResponseUnauthorized:
      Type: AWS::ApiGateway::GatewayResponse
      Properties:
        ResponseParameters:
          gatewayresponse.header.Access-Control-Allow-Origin: "'*'"
          gatewayresponse.header.Access-Control-Allow-Headers: "'Content-Type,Authorization,X-Amz-Date,X-Api-Key,X-Amz-Security-Token'"
          gatewayresponse.header.Access-Control-Allow-Methods: "'GET,POST,PUT,DELETE,OPTIONS'"
        ResponseType: UNAUTHORIZED
        RestApiId:
          Ref: ApiGatewayRestApi

    # Gateway Response for Access Denied (403)
    GatewayResponseAccessDenied:
      Type: AWS::ApiGateway::GatewayResponse
      Properties:
        ResponseParameters:
          gatewayresponse.header.Access-Control-Allow-Origin: "'*'"
          gatewayresponse.header.Access-Control-Allow-Headers: "'Content-Type,Authorization,X-Amz-Date,X-Api-Key,X-Amz-Security-Token'"
          gatewayresponse.header.Access-Control-Allow-Methods: "'GET,POST,PUT,DELETE,OPTIONS'"
        ResponseType: ACCESS_DENIED
        RestApiId:
          Ref: ApiGatewayRestApi

    # Gateway Response for 4XX errors
    GatewayResponse4xx:
      Type: AWS::ApiGateway::GatewayResponse
      Properties:
        ResponseParameters:
          gatewayresponse.header.Access-Control-Allow-Origin: "'*'"
          gatewayresponse.header.Access-Control-Allow-Headers: "'Content-Type,Authorization,X-Amz-Date,X-Api-Key,X-Amz-Security-Token'"
          gatewayresponse.header.Access-Control-Allow-Methods: "'GET,POST,PUT,DELETE,OPTIONS'"
        ResponseType: DEFAULT_4XX
        RestApiId:
          Ref: ApiGatewayRestApi
```

---

## 📝 배포 절차

### 사전 준비

#### 1. 환경 변수 설정
```bash
# ~/.bashrc 또는 ~/.zshrc에 추가
export JWT_SECRET="entangle-secret-key-prod-2025"
export COGNITO_USER_POOL_ID="ap-northeast-2_pkcnyoUZl"
export COGNITO_CLIENT_ID="2qftebvqpsf9spe57tdkvfudaa"

# 적용
source ~/.bashrc  # 또는 source ~/.zshrc
```

#### 2. AWS Credentials 확인
```bash
aws sts get-caller-identity
# 출력 예시:
# {
#   "UserId": "...",
#   "Account": "447053375857",
#   "Arn": "arn:aws:iam::447053375857:user/..."
# }
```

### 배포 Step 1: auth-service

```bash
cd /Users/suhee/bench-aiden/entangle_interactive/backend/auth-service

# 1. 환경 변수 확인
echo $JWT_SECRET
echo $COGNITO_USER_POOL_ID
echo $COGNITO_CLIENT_ID

# 2. serverless.yml 검증
npx serverless print --stage prod | head -50

# 3. 배포
npx serverless deploy --stage prod --verbose

# 4. 배포 확인
aws lambda get-function-configuration \
  --function-name entangle-auth-prod-getUserProfile \
  --region ap-northeast-2 \
  --query 'LastModified'

# 5. API Gateway authorizer 확인
aws apigateway get-method \
  --rest-api-id xrpuzj1b7g \
  --resource-id pzb0aa \
  --http-method GET \
  --region ap-northeast-2 \
  --query 'authorizationType'
# 예상 출력: "NONE" (authorizer 제거됨)
```

### 배포 Step 2: consultation-service

```bash
cd /Users/suhee/bench-aiden/entangle_interactive/backend/consultation-service

# 1. 의존성 설치 (aws-jwt-verify 추가)
npm install

# 2. serverless.yml 검증
npx serverless print --stage prod | grep -A 10 "customAuthorizer:"

# 3. 배포
npx serverless deploy --stage prod --verbose

# 4. 배포 확인 - Custom Authorizer 함수 생성 확인
aws lambda list-functions \
  --region ap-northeast-2 \
  --query "Functions[?starts_with(FunctionName, 'entangle-consultation-service-prod-custom')]"
# 예상: customAuthorizer 함수가 목록에 나타남

# 5. API Gateway authorizer 확인
aws apigateway get-authorizers \
  --rest-api-id 1j9df91t9h \
  --region ap-northeast-2 \
  --query "items[?name=='customAuthorizer']"
# 예상: customAuthorizer가 목록에 나타남

# 6. getPatientGuidedSessions 메서드 authorizer 확인
aws apigateway get-method \
  --rest-api-id 1j9df91t9h \
  --resource-id lj42xv \
  --http-method GET \
  --region ap-northeast-2 \
  --query '{authType: authorizationType, authId: authorizerId}'
# 예상: authType이 "CUSTOM"으로 변경됨
```

---

## 🧪 배포 후 테스트 계획

### Test 1: 환자 로그인 후 리로딩 테스트

#### 테스트 시나리오
```
1. https://app.entanglecare.com/patient-login 접속
2. 환자 번호: 11111111, 생년월일: (실제 값) 입력
3. 로그인 성공 확인
4. 브라우저 새로고침 (F5 또는 Cmd+R)
5. 로그아웃되지 않고 로그인 상태 유지 확인
```

#### 예상 결과
```
✅ 성공:
- 새로고침 후에도 로그인 상태 유지
- /auth/profile API 200 OK 응답
- 사용자 정보 정상 표시

❌ 실패 (배포 전 상태):
- 새로고침 시 로그인 페이지로 리다이렉트
- /auth/profile API 401 Unauthorized
```

#### 디버깅 로그 확인
```bash
# CloudWatch Logs 확인
aws logs tail /aws/lambda/entangle-auth-prod-getUserProfile \
  --region ap-northeast-2 \
  --follow \
  --filter-pattern "getUserProfile"
```

**예상 로그**:
```
[getUserProfile] JWT token verified, userId: {patient_userId}
[getUserProfile] userId: {patient_userId}
```

### Test 2: 의사 대시보드 환자 상담 기록 조회 테스트

#### 테스트 시나리오
```
1. 의사 계정으로 로그인 (aiden02095@gmail.com)
2. /doctor/patients 페이지 접속
3. 환자 P20251025003 (11111111) 클릭
4. "AI 상담 진행도" 탭 클릭
5. CORS 에러 없이 상담 기록 표시 확인
```

#### 예상 결과
```
✅ 성공:
- CORS 에러 없음
- /patients/P20251025003/guided-sessions API 호출 성공
- 빈 배열 또는 세션 목록 반환 (CORS 헤더 포함)

❌ 실패 (배포 전 상태):
- CORS policy 에러
- "Access-Control-Allow-Origin header is not present" 에러
```

#### 디버깅 로그 확인
```bash
# Custom Authorizer 로그
aws logs tail /aws/lambda/entangle-consultation-service-prod-customAuthorizer \
  --region ap-northeast-2 \
  --follow

# getPatientGuidedSessions 로그
aws logs tail /aws/lambda/entangle-consultation-service-prod-getPatientGuidedSessions \
  --region ap-northeast-2 \
  --follow \
  --filter-pattern "getPatientGuidedSessions"
```

**예상 로그 (Custom Authorizer)**:
```
[Authorizer] Cognito token verified, userId: {doctor_userId}
# 또는
[Authorizer] JWT token verified, userId: {patient_userId}
```

**예상 로그 (getPatientGuidedSessions)**:
```
[getPatientGuidedSessions] User: {userId, email, role, requestedPatientId}
[getPatientGuidedSessions] Permission granted, querying sessions for patient: P20251025003
[getPatientGuidedSessions] Found 0 sessions
# 또는
[getPatientGuidedSessions] Patient number detected (not Cognito userId), returning empty sessions
```

### Test 3: 환자 직접 상담 진행 테스트

#### 테스트 시나리오
```
1. 환자 로그인 (11111111)
2. /consultation 페이지 접속
3. AI 상담 시작 (createGuidedSession API 호출)
4. 비디오 시청 및 질문 진행
5. 세션 저장 확인
```

#### 예상 결과
```
✅ 성공:
- Custom Authorizer가 환자 JWT 토큰 허용
- createGuidedSession API 성공
- 세션이 DynamoDB에 저장됨 (patientId = userId)

❌ 실패 (배포 전 상태):
- Cognito Authorizer가 JWT 거부
- 401 Unauthorized + CORS 에러
```

---

## 🚨 예상 문제 및 해결 방법

### 문제 1: 환경 변수 누락

**증상**:
```
Error: Cannot resolve variable at "provider.environment.JWT_SECRET"
```

**해결**:
```bash
# 환경 변수 확인
echo $JWT_SECRET
echo $COGNITO_USER_POOL_ID
echo $COGNITO_CLIENT_ID

# 누락 시 설정
export JWT_SECRET="entangle-secret-key-prod-2025"
export COGNITO_USER_POOL_ID="ap-northeast-2_pkcnyoUZl"
export COGNITO_CLIENT_ID="2qftebvqpsf9spe57tdkvfudaa"
```

### 문제 2: Custom Authorizer 배포 실패

**증상**:
```
Error: The provided execution role does not have permissions to call CreateFunction
```

**해결**:
```bash
# IAM 권한 확인
aws iam get-user

# serverless.yml에 iamRoleStatements 확인
# Lambda 실행 권한이 provider.iam.role.statements에 정의되어 있어야 함
```

### 문제 3: Authorizer 캐시 문제

**증상**:
- 배포 후에도 이전 authorizer 동작
- API Gateway가 이전 authorizer 사용

**해결**:
```bash
# API Gateway 배포 강제 재생성
npx serverless deploy --stage prod --force

# 또는 캐시 무효화
aws apigateway flush-stage-cache \
  --rest-api-id 1j9df91t9h \
  --stage-name prod \
  --region ap-northeast-2
```

### 문제 4: CORS 헤더 여전히 누락

**증상**:
- Custom Authorizer 배포 후에도 CORS 에러 지속

**원인**:
- GatewayResponse 리소스가 배포되지 않음

**해결**:
```bash
# serverless.yml에 GatewayResponse 추가 (2.5절 참조)
# 재배포
npx serverless deploy --stage prod
```

---

## 📊 배포 체크리스트

### 배포 전 체크리스트

- [ ] 환경 변수 설정 확인 (JWT_SECRET, COGNITO_USER_POOL_ID, COGNITO_CLIENT_ID)
- [ ] AWS Credentials 유효성 확인 (aws sts get-caller-identity)
- [ ] serverless.yml 문법 검증 (npx serverless print)
- [ ] package.json 의존성 설치 (npm install)
- [ ] Git 커밋 및 푸시 완료
- [ ] 로컬 코드와 배포 코드 일치 확인

### auth-service 배포 체크리스트

- [ ] getUserProfile authorizer 제거 확인 (serverless.yml)
- [ ] Handler dual token verification 로직 확인 (getUserProfile.ts)
- [ ] 배포 성공 (npx serverless deploy --stage prod)
- [ ] Lambda 함수 업데이트 시간 확인 (LastModified)
- [ ] API Gateway GET /auth/profile authorizer 제거 확인 (authorizationType: NONE)

### consultation-service 배포 체크리스트

- [ ] customAuthorizer 함수 추가 확인 (authorizer.js)
- [ ] serverless.yml에 customAuthorizer 정의 확인
- [ ] getPatientGuidedSessions authorizer 변경 확인 (customAuthorizer 사용)
- [ ] Handler context 사용 코드 변경 확인 (handler.js)
- [ ] package.json에 aws-jwt-verify 추가 확인
- [ ] 배포 성공 (npx serverless deploy --stage prod)
- [ ] Custom Authorizer Lambda 함수 생성 확인
- [ ] API Gateway Custom Authorizer 생성 확인
- [ ] GET /patients/{id}/guided-sessions authorizer 변경 확인 (type: CUSTOM)
- [ ] (선택) GatewayResponse 리소스 배포 확인

### 배포 후 테스트 체크리스트

- [ ] Test 1: 환자 로그인 후 리로딩 (로그아웃 안됨)
- [ ] Test 2: 의사 대시보드 환자 상담 기록 조회 (CORS 에러 없음)
- [ ] Test 3: 환자 AI 상담 진행 (세션 생성 성공)
- [ ] CloudWatch Logs 확인 (에러 없음)
- [ ] 브라우저 DevTools Network 탭 확인 (401 에러 없음)
- [ ] 프로덕션 환경 정상 동작 확인

---

## 📈 성공 기준

### 기능 정상화 기준

#### 문제 1 해결
```
✅ 환자 로그인 후 페이지 리로딩 시:
- 로그아웃되지 않음
- GET /auth/profile → 200 OK
- 사용자 정보 정상 표시
- 쿠키 유지
```

#### 문제 2 해결
```
✅ 의사 대시보드 환자 상담 기록 조회 시:
- CORS 에러 없음
- GET /patients/{id}/guided-sessions → 200 OK 또는 적절한 에러 (CORS 헤더 포함)
- 빈 배열 또는 세션 목록 정상 표시
```

### 모니터링 지표

```
CloudWatch Metrics:
- Lambda Errors: 0
- Lambda Duration: < 1000ms
- API Gateway 4XX Errors: 정상적인 인증 실패만 (비정상 토큰)
- API Gateway 5XX Errors: 0
```

---

## 🔄 롤백 계획

### 롤백이 필요한 경우

- 배포 후 5XX 에러 급증
- 정상 사용자 로그인 불가
- 프로덕션 서비스 장애 발생

### 롤백 절차

#### auth-service 롤백
```bash
cd backend/auth-service

# 이전 배포 버전 확인
npx serverless deploy list --stage prod

# 특정 타임스탬프로 롤백
npx serverless rollback --timestamp 1729848115000 --stage prod

# 또는 Git에서 이전 커밋으로 복구 후 재배포
git checkout <previous_commit_hash> -- backend/auth-service/
npx serverless deploy --stage prod
```

#### consultation-service 롤백
```bash
cd backend/consultation-service

# 이전 배포 버전 확인
npx serverless deploy list --stage prod

# 특정 타임스탬프로 롤백
npx serverless rollback --timestamp 1729848489000 --stage prod

# 또는 Git에서 이전 커밋으로 복구 후 재배포
git checkout <previous_commit_hash> -- backend/consultation-service/
npx serverless deploy --stage prod
```

---

## 📚 관련 문서

- [PATIENT_AUTH_ANALYSIS_2025-10-26.md](./PATIENT_AUTH_ANALYSIS_2025-10-26.md) - 문제 상세 분석
- [AWS API Gateway Authorizers 공식 문서](https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-use-lambda-authorizer.html)
- [AWS JWT Verify 라이브러리](https://github.com/awslabs/aws-jwt-verify)
- [Serverless Framework Documentation](https://www.serverless.com/framework/docs)

---

**다음 단계**: 배포 실행 및 테스트
