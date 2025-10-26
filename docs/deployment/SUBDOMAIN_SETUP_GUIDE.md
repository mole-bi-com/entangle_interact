# Subdomain Setup Guide

## Overview

Entangle Platform uses a subdomain architecture to separate public marketing pages from authenticated application pages:

**Main Domain** (`entanglecare.com`, `www.entanglecare.com`):
- Landing page and public content only
- Pages: `/`, `/about`, `/faq`, `/pricing`, `/terms`, `/privacy`, etc.

**App Subdomain** (`app.entanglecare.com`):
- All authenticated pages and application features
- Pages: `/login`, `/signup`, `/doctor/dashboard`, `/consultation`, etc.

## Architecture

### 1. Next.js Middleware

**File**: `/frontend/middleware.ts`

Handles automatic cross-domain redirects:
- Main domain → App subdomain (when accessing app pages)
- App subdomain → Main domain (when accessing public pages)
- Skips localhost for local development

### 2. URL Utility Functions

**File**: `/frontend/lib/utils/urls.ts`

Provides helper functions for generating cross-domain URLs:
- `getAppUrl(path)` - Get app subdomain URL
- `getMainUrl(path)` - Get main domain URL
- `getCurrentDomain()` - Detect current domain type
- `isLocalhost()` - Check if running locally

### 3. Environment Variables

Required environment variables for subdomain routing:

#### Development (`.env.local`)
```bash
# App subdomain URL
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Main domain URL
NEXT_PUBLIC_MAIN_URL=http://localhost:3000
```

#### Production (AWS Amplify Console)
```bash
# App subdomain URL
NEXT_PUBLIC_APP_URL=https://app.entanglecare.com

# Main domain URL
NEXT_PUBLIC_MAIN_URL=https://entanglecare.com
```

## Deployment Steps

### Step 1: Configure Environment Variables in AWS Amplify

1. Go to AWS Amplify Console → Your App → Environment variables
2. Add the following production environment variables:

```
NEXT_PUBLIC_APP_URL=https://app.entanglecare.com
NEXT_PUBLIC_MAIN_URL=https://entanglecare.com
```

3. Save and trigger a new deployment

### Step 2: Verify DNS and Subdomain Configuration

Ensure these subdomains are configured in AWS Amplify:

| Subdomain | Branch | Status |
|-----------|--------|--------|
| `entanglecare.com` | main | ✅ Active |
| `www.entanglecare.com` | main | ✅ Active |
| `app.entanglecare.com` | main | ✅ Active |

**Note**: These should already be configured per [DOMAIN_SETUP.md](./DOMAIN_SETUP.md)

### Step 3: Test Cross-Domain Navigation

After deployment, test the following scenarios:

#### Test 1: Landing Page → App Subdomain
1. Visit `https://entanglecare.com`
2. Click "수술 가이드 시작하기" button
3. ✅ Should redirect to `https://app.entanglecare.com/consultation`

#### Test 2: Authenticated User Redirect
1. Log in at `https://app.entanglecare.com/login`
2. Visit `https://entanglecare.com`
3. ✅ Doctor should redirect to `https://app.entanglecare.com/doctor/dashboard`
4. ✅ Patient should redirect to `https://app.entanglecare.com/consultation`

#### Test 3: App Subdomain → Main Domain
1. Visit `https://app.entanglecare.com/about`
2. ✅ Should redirect to `https://entanglecare.com/about`

## How It Works

### Landing Page Redirect Logic

**File**: `/frontend/app/page.tsx` (lines 19-51)

```typescript
useEffect(() => {
  if (isAuthenticated && user) {
    // Determine redirect path based on role
    let redirectPath = '/';
    if (user.role === 'admin') redirectPath = '/admin';
    else if (user.role === 'doctor') redirectPath = '/doctor/dashboard';
    else if (user.role === 'patient') redirectPath = '/consultation';

    // Get app subdomain URL
    const appUrl = getAppUrl(redirectPath);

    // Cross-domain redirect (entanglecare.com → app.entanglecare.com)
    if (currentOrigin !== targetOrigin) {
      window.location.href = appUrl;
    }
  }
}, [isAuthenticated, user, router]);
```

### Middleware Logic

**File**: `/frontend/middleware.ts`

```typescript
// 1. Main domain accessing app pages → redirect to app subdomain
if (isMainDomain && isAppPage) {
  url.hostname = 'app.entanglecare.com';
  return NextResponse.redirect(url);
}

// 2. App subdomain accessing public pages → redirect to main domain
if (isAppDomain && isPublicPage) {
  url.hostname = 'entanglecare.com';
  return NextResponse.redirect(url);
}
```

## Page Routing

### Public Pages (Main Domain Only)

These pages are only accessible on `entanglecare.com`:
- `/` - Landing page
- `/about` - About page
- `/faq` - FAQ
- `/pricing` - Pricing
- `/terms` - Terms of Service
- `/privacy` - Privacy Policy
- `/medical` - Medical Disclaimer
- `/contact` - Contact
- `/partnership` - Partnership

### App Pages (App Subdomain Only)

These pages are only accessible on `app.entanglecare.com`:
- `/login` - User login
- `/signup` - Doctor signup
- `/verify-email` - Email verification
- `/forgot-password` - Password reset
- `/patient-login` - Patient login
- `/consultation` - AI consultation (patient)
- `/profile` - User profile
- `/doctor/*` - Doctor pages
- `/admin/*` - Admin pages

## Local Development

No changes needed for local development! The middleware automatically detects `localhost` and skips domain redirects.

```bash
# Both URLs work locally
http://localhost:3000/
http://localhost:3000/login
http://localhost:3000/doctor/dashboard
```

## Troubleshooting

### Issue: Infinite redirect loop

**Cause**: Middleware not detecting correct domain

**Solution**:
1. Check middleware matcher config
2. Verify environment variables are set correctly
3. Clear browser cache and cookies

### Issue: Cross-domain authentication not working

**Cause**: Cookies are domain-specific

**Solution**:
- Cookies are set on the app subdomain (`app.entanglecare.com`)
- Main domain needs to redirect to app subdomain for authentication

### Issue: App pages accessible on main domain

**Cause**: Middleware not working or not deployed

**Solution**:
1. Verify `middleware.ts` exists in project root
2. Check middleware matcher config
3. Redeploy to AWS Amplify

## Related Documentation

- [Domain Setup Guide](./DOMAIN_SETUP.md) - DNS and subdomain configuration
- [Environment Setup](../developer/ENV_SETUP.md) - Environment variables
- [Production Readiness Checklist](./PRODUCTION_READINESS_CHECKLIST.md)

---

**Document Version**: 1.0.0
**Last Updated**: 2025-10-25
**Author**: Entangle Platform Team
