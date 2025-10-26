# GitHub Secrets Configuration

Quick reference for setting up GitHub Secrets required for CI/CD pipelines.

---

## 🔑 How to Add Secrets

1. Go to your GitHub repository
2. Click **Settings** (top menu)
3. In the left sidebar, click **Secrets and variables** → **Actions**
4. Click **New repository secret**
5. Enter name and value
6. Click **Add secret**

---

## 📋 Required Secrets List

Copy and paste these into GitHub Secrets:

### AWS Credentials
```
Name: AWS_ACCESS_KEY_ID
Value: [Your AWS Access Key]

Name: AWS_SECRET_ACCESS_KEY
Value: [Your AWS Secret Key]
```

### Cognito Configuration
```
Name: COGNITO_USER_POOL_ID
Value: ap-northeast-2_XXXXXXXXX

Name: COGNITO_CLIENT_ID
Value: xxxxxxxxxxxxxxxxxxxxx
```

### Application Secrets
```
Name: JWT_SECRET
Value: [Generate with: openssl rand -hex 32]

Name: HEYGEN_API_KEY
Value: [From https://app.heygen.com/settings]
```

### API Gateway URLs (Optional - after first backend deployment)
```
Name: NEXT_PUBLIC_AUTH_SERVICE_URL
Value: https://xxx.execute-api.ap-northeast-2.amazonaws.com/prod

Name: NEXT_PUBLIC_ADMIN_SERVICE_URL
Value: https://yyy.execute-api.ap-northeast-2.amazonaws.com/prod

Name: NEXT_PUBLIC_PATIENT_SERVICE_URL
Value: https://zzz.execute-api.ap-northeast-2.amazonaws.com/prod

Name: NEXT_PUBLIC_CONSULTATION_SERVICE_URL
Value: https://www.execute-api.ap-northeast-2.amazonaws.com/prod
```

---

## 🔒 Security Tips

- Never commit secrets to the repository
- Rotate secrets regularly (especially JWT_SECRET)
- Use different secrets for dev/staging/prod
- Limit AWS IAM permissions to minimum required
- Enable audit logging for secret access

---

## ✅ Verification

After adding secrets, verify they work:

```bash
# Check workflow runs successfully:
# GitHub → Actions → Select latest workflow → Check status
```

---

**Need help?** See [CI/CD Setup Guide](./CICD_SETUP.md)
