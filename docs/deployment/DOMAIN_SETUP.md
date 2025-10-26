# Domain Setup Guide

## Domain Information

### Primary Domain: entanglecare.com

**Registration Details:**
- Domain: `entanglecare.com`
- Registrar: AWS Route 53
- Registration Date: October 19, 2025 (UTC+09:00)
- Expiration Date: October 19, 2026
- Auto-renewal: **Enabled**
- Transfer Lock: **Disabled**

**Domain Status Codes:**
- `addPeriod` - Domain recently registered
- `ok` - Domain is active and operational

**DNSSEC:**
- Status: Not configured
- Note: DNSSEC can be enabled in Route 53 for additional security

### Name Servers

The domain is configured with AWS Route 53 name servers:

```
ns-1640.awsdns-13.co.uk
ns-712.awsdns-25.net
ns-91.awsdns-11.com
ns-1392.awsdns-46.org
```

## Current Domain Configuration

### ✅ Active Subdomains (Configured)

| Subdomain | Target | Branch | Purpose | Status |
|-----------|--------|--------|---------|--------|
| `entanglecare.com` | CloudFront | main | Root domain (redirects to app) | ✅ Active |
| `app.entanglecare.com` | CloudFront | main | Main application | ✅ Active |
| `www.entanglecare.com` | CloudFront | main | WWW redirect | ✅ Active |

### 🔜 Planned Subdomains (Future)

| Subdomain | Target | Purpose | Status |
|-----------|--------|---------|--------|
| `api.entanglecare.com` | API Gateway | Backend REST APIs | 📋 Planned |
| `dev.entanglecare.com` | CloudFront | Development/Staging | 📋 Planned |
| `admin.entanglecare.com` | CloudFront | Admin dashboard | 📋 Optional |

## AWS Amplify Domain Connection

### Prerequisites
- AWS Amplify app deployed (Current: `d2nsi582lmr8cv.amplifyapp.com`)
- Domain registered in Route 53 (same AWS account recommended)
- Access to AWS Console or AWS CLI

### Connection Methods

#### Method 1: AWS Console (Recommended)

1. **Navigate to Amplify Console**
   ```
   AWS Console → AWS Amplify → Your App → Domain management
   ```

2. **Add Custom Domain**
   - Click "Add domain"
   - Select `entanglecare.com` from dropdown (if in same account)
   - Or enter domain name manually

3. **Configure Subdomains**
   - Root domain: `entanglecare.com` → `main` branch
   - App subdomain: `app.entanglecare.com` → `main` branch
   - WWW subdomain: `www.entanglecare.com` → `main` branch
   - (Optional) Staging: `dev.entanglecare.com` → `develop` branch (requires develop branch)

4. **SSL/TLS Certificate**
   - Amplify automatically provisions SSL certificate via ACM
   - Certificate validation via DNS (automatic if using Route 53)
   - Wait 15-30 minutes for certificate issuance

5. **DNS Configuration**
   - Amplify automatically creates required DNS records in Route 53
   - Records created:
     - A record (IPv4) for root domain
     - AAAA record (IPv6) for root domain
     - CNAME record for www subdomain
     - CNAME records for SSL validation

6. **Verification**
   - Domain status will show "Available" when ready
   - Test: `https://entanglecare.com`
   - Test: `https://www.entanglecare.com`

#### Method 2: AWS CLI

```bash
# Add domain to Amplify app (✅ Already configured)
aws amplify create-domain-association \
  --app-id d2nsi582lmr8cv \
  --domain-name entanglecare.com \
  --enable-auto-sub-domain \
  --sub-domain-settings '[
    {
      "prefix": "",
      "branchName": "main"
    },
    {
      "prefix": "www",
      "branchName": "main"
    },
    {
      "prefix": "app",
      "branchName": "main"
    }
  ]' \
  --region ap-northeast-2

# Check domain status
aws amplify get-domain-association \
  --app-id d2nsi582lmr8cv \
  --domain-name entanglecare.com \
  --region ap-northeast-2

# Update subdomain (add dev subdomain when develop branch exists)
aws amplify update-domain-association \
  --app-id d2nsi582lmr8cv \
  --domain-name entanglecare.com \
  --enable-auto-sub-domain \
  --sub-domain-settings '[
    {"prefix": "", "branchName": "main"},
    {"prefix": "www", "branchName": "main"},
    {"prefix": "app", "branchName": "main"},
    {"prefix": "dev", "branchName": "develop"}
  ]' \
  --region ap-northeast-2
```

### Expected Timeline

| Step | Duration | Status Indicator |
|------|----------|------------------|
| DNS propagation | 5-10 minutes | "Pending verification" |
| SSL certificate issuance | 15-30 minutes | "Pending certificate" |
| Domain activation | 1-2 minutes | "Available" |
| **Total** | **20-45 minutes** | **"Available"** |

### DNS Records (Auto-created by Amplify)

After connection, Route 53 will have these records:

```
# Root domain (✅ Active)
entanglecare.com.               A      d1fw5kat2x96p9.cloudfront.net (Alias)

# App subdomain (✅ Active)
app.entanglecare.com.           CNAME  d1fw5kat2x96p9.cloudfront.net

# WWW subdomain (✅ Active)
www.entanglecare.com.           CNAME  d1fw5kat2x96p9.cloudfront.net

# SSL validation (✅ Active)
_cc15eedee825b00c0f7c7d3dde246b7e.entanglecare.com.  CNAME  _92a54266df19e510f7d7fd32202c00c1.xlfgrmvvlj.acm-validations.aws.
```

**Verification Command:**
```bash
aws route53 list-resource-record-sets \
  --hosted-zone-id Z01383662Y113F5EFCY2W \
  --region ap-northeast-2
```

## Domain Management

### Monitoring
- **Route 53 Dashboard**: Check DNS query metrics
- **Amplify Console**: Monitor domain status and SSL certificate
- **CloudWatch**: Set up alarms for domain health

### Renewal
- Auto-renewal is **enabled**
- Renewal cost: ~$12/year for .com domain
- Renewal notification: 45 days before expiration
- AWS will automatically charge registered payment method

### Security Best Practices

1. **Enable DNSSEC** (Optional but recommended)
   ```bash
   aws route53 enable-domain-dnssec \
     --hosted-zone-id [YOUR_ZONE_ID]
   ```

2. **Enable Transfer Lock** (if not planning to transfer)
   - Route 53 → Registered domains → entanglecare.com → Transfer lock: Enable

3. **Protect Hosted Zone**
   - Use IAM policies to restrict access to Route 53
   - Enable CloudTrail for DNS change auditing

4. **Monitor Certificate Expiration**
   - Amplify auto-renews certificates
   - Set up CloudWatch alarm for certificate expiration (backup)

## Troubleshooting

### Domain not resolving
```bash
# Check DNS propagation
dig entanglecare.com
nslookup entanglecare.com

# Check name servers
dig NS entanglecare.com
```

### SSL certificate issues
- Verify ACM certificate status in AWS Certificate Manager
- Check DNS validation records in Route 53
- Wait full 30 minutes before troubleshooting

### WWW redirect not working
- Ensure both root and www are configured in Amplify
- Check Amplify automatic redirects are enabled

## Additional Configuration

### API Subdomain Setup (api.entanglecare.com)

When backend services are deployed to API Gateway, configure the API subdomain:

#### Step 1: Deploy Backend Services
```bash
# Deploy backend services to get API Gateway URL
cd backend/auth-service
serverless deploy --stage prod

# Note the API Gateway endpoint:
# Example: https://abc123xyz.execute-api.ap-northeast-2.amazonaws.com/prod
```

#### Step 2: Add Custom Domain to API Gateway

**Option A: Using AWS Console**
```
1. AWS Console → API Gateway → Custom domain names
2. Click "Create"
3. Domain name: api.entanglecare.com
4. Endpoint: Regional
5. ACM certificate: Request new certificate for api.entanglecare.com
6. Add API mappings for each service:
   - /auth → auth-service API
   - /admin → admin-service API
   - /consultation → consultation-service API
   - /patient → patient-service API
```

**Option B: Using AWS CLI**
```bash
# 1. Request ACM certificate for API subdomain
aws acm request-certificate \
  --domain-name api.entanglecare.com \
  --validation-method DNS \
  --region ap-northeast-2

# 2. Get certificate ARN from output, then create custom domain
aws apigateway create-domain-name \
  --domain-name api.entanglecare.com \
  --regional-certificate-arn arn:aws:acm:ap-northeast-2:447053375857:certificate/[CERT-ID] \
  --endpoint-configuration types=REGIONAL \
  --region ap-northeast-2

# 3. Add DNS record in Route 53
aws route53 change-resource-record-sets \
  --hosted-zone-id Z01383662Y113F5EFCY2W \
  --change-batch '{
    "Changes": [{
      "Action": "CREATE",
      "ResourceRecordSet": {
        "Name": "api.entanglecare.com",
        "Type": "CNAME",
        "TTL": 300,
        "ResourceRecords": [{"Value": "[API-GATEWAY-DOMAIN]"}]
      }
    }]
  }'
```

#### Step 3: Update Frontend Environment Variables
```bash
# In AWS Amplify Console → Environment variables
NEXT_PUBLIC_AUTH_SERVICE_URL=https://api.entanglecare.com/auth
NEXT_PUBLIC_ADMIN_SERVICE_URL=https://api.entanglecare.com/admin
NEXT_PUBLIC_PATIENT_SERVICE_URL=https://api.entanglecare.com/patient
NEXT_PUBLIC_CONSULTATION_SERVICE_URL=https://api.entanglecare.com/consultation
```

### Development Subdomain Setup (dev.entanglecare.com)

When ready to add staging environment:

```bash
# 1. Create develop branch
git checkout -b develop
git push -u origin develop

# 2. Add develop branch to Amplify
aws amplify create-branch \
  --app-id d2nsi582lmr8cv \
  --branch-name develop \
  --region ap-northeast-2

# 3. Update domain association to include dev subdomain
aws amplify update-domain-association \
  --app-id d2nsi582lmr8cv \
  --domain-name entanglecare.com \
  --enable-auto-sub-domain \
  --sub-domain-settings '[
    {"prefix": "", "branchName": "main"},
    {"prefix": "www", "branchName": "main"},
    {"prefix": "app", "branchName": "main"},
    {"prefix": "dev", "branchName": "develop"}
  ]' \
  --region ap-northeast-2
```

### Email Setup (Future)
For sending emails from @entanglecare.com:
- Use AWS SES (Simple Email Service)
- Configure MX and SPF records
- See: [EMAIL_SETUP.md](./EMAIL_SETUP.md) (to be created)

### Subdomain Strategy Summary
```
entanglecare.com          → Production (main branch) - Redirects to app
www.entanglecare.com      → Production (main branch) - Redirects to app
app.entanglecare.com      → Production frontend (main branch) ✅ Active
dev.entanglecare.com      → Development/Staging (develop branch) 📋 Planned
api.entanglecare.com      → API Gateway (backend services) 📋 Planned
admin.entanglecare.com    → Admin panel (optional) 📋 Optional
```

## References

- [AWS Amplify Custom Domains Documentation](https://docs.aws.amazon.com/amplify/latest/userguide/custom-domains.html)
- [Route 53 Domain Registration](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/domain-register.html)
- [AWS Certificate Manager](https://docs.aws.amazon.com/acm/latest/userguide/acm-overview.html)

---

**Document Version**: 1.0.0
**Last Updated**: 2025-10-19
**Next Review**: Before domain expiration (2026-10-19)
