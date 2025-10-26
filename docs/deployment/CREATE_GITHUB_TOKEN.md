# GitHub Personal Access Token 생성 방법

## 1. Token 생성 페이지로 이동

**바로가기:** https://github.com/settings/tokens/new

## 2. Token 설정

### Note (이름):
```
Claude Code - CI/CD Secrets Management
```

### Expiration:
```
90 days (또는 원하는 기간)
```

### Select scopes (필수 권한 체크):
- ✅ **repo** (전체 체크)
  - repo:status
  - repo_deployment
  - public_repo
  - repo:invite
  - security_events

- ✅ **workflow** (GitHub Actions 관리)

- ✅ **admin:org** → **read:org** (조직 정보 읽기)

## 3. Generate token 클릭

## 4. Token 복사
⚠️ **중요:** Token은 한 번만 표시됩니다. 즉시 복사하세요!

## 5. Token 사용

생성된 Token을 복사한 후, 터미널에서 다음 명령어 실행:

```bash
echo 'YOUR_TOKEN_HERE' | gh auth login --with-token
```

또는 Claude Code에게 Token을 알려주시면 자동으로 진행합니다.

---

**준비되면 생성한 Token을 알려주세요!**
