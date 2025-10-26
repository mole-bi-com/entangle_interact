# AWS Amplify 환경 변수 설정 가이드

## 📋 설정 필요한 환경 변수

다음 2개의 환경 변수를 AWS Amplify 콘솔에서 추가해야 합니다:

```
NEXT_PUBLIC_APP_URL=https://app.entanglecare.com
NEXT_PUBLIC_MAIN_URL=https://entanglecare.com
```

## 🔧 설정 방법

### 1. AWS Amplify 콘솔 접속

**URL**: https://ap-northeast-2.console.aws.amazon.com/amplify/apps/d2nsi582lmr8cv/settings/variables

또는:

1. AWS Console → Amplify 서비스로 이동
2. `entangle_interactive` 앱 선택
3. 왼쪽 메뉴에서 **App settings → Environment variables** 클릭

### 2. 환경 변수 추가

**"Manage variables"** 버튼 클릭 후 다음 변수들을 추가:

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_APP_URL` | `https://app.entanglecare.com` |
| `NEXT_PUBLIC_MAIN_URL` | `https://entanglecare.com` |

### 3. 저장 및 재배포

1. **Save** 버튼 클릭
2. 왼쪽 메뉴에서 **App settings → Build settings**로 이동
3. **Redeploy this version** 버튼 클릭하여 최신 코드 재배포

## ✅ 확인 사항

재배포 후 다음 사항들이 정상 작동하는지 확인:

- [ ] https://entanglecare.com/ 에서 "환자 로그인" 버튼 클릭 시 https://app.entanglecare.com/patient-login으로 이동
- [ ] https://entanglecare.com/ 에서 "의사/관리자 로그인" 버튼 클릭 시 https://app.entanglecare.com/login으로 이동
- [ ] https://entanglecare.com/ 에서 "회원가입" 버튼 클릭 시 https://app.entanglecare.com/signup으로 이동
- [ ] https://entanglecare.com/about 페이지에서 로고 클릭 시 https://entanglecare.com/으로 이동
- [ ] https://app.entanglecare.com (로그인 후) 로고 클릭 시 역할별 홈으로 이동

## 📝 현재 설정된 환경 변수 (참고)

```json
{
  "AMPLIFY_MONOREPO_APP_ROOT": "frontend",
  "HEYGEN_API_KEY": "MmNkNTUxYTFhYzRlNGFiMjlkYTI1NzI2NGZjOTZkZGYtMTc1NTczNjYxMA==",
  "JWT_SECRET": "entangle-jwt-secret-key-2024-production-do-not-share",
  "NEXT_PUBLIC_ADMIN_API_URL": "https://y40ojgynh1.execute-api.ap-northeast-2.amazonaws.com/prod",
  "NEXT_PUBLIC_API_GATEWAY_URL": "https://xrpuzj1b7g.execute-api.ap-northeast-2.amazonaws.com/prod",
  "NEXT_PUBLIC_AWS_REGION": "ap-northeast-2",
  "NEXT_PUBLIC_COGNITO_CLIENT_ID": "2qftebvqpsf9spe57tdkvfudaa",
  "NEXT_PUBLIC_COGNITO_USER_POOL_ID": "ap-northeast-2_pkcnyoUZl",
  "NEXT_PUBLIC_CONSULTATION_SERVICE_URL": "https://1j9df91t9h.execute-api.ap-northeast-2.amazonaws.com/prod",
  "NEXT_PUBLIC_PATIENT_SERVICE_URL": "https://0oh5r86ep8.execute-api.ap-northeast-2.amazonaws.com/prod"
}
```

## ⚠️ 주의사항

- 환경 변수 변경 후 **반드시 재배포**해야 적용됩니다
- 재배포는 약 3-5분 소요됩니다
- 캐시 때문에 바로 반영되지 않을 수 있으니 브라우저 캐시를 지우고 확인하세요

---

**Last Updated**: 2025-10-25
**App ID**: d2nsi582lmr8cv
**Region**: ap-northeast-2
