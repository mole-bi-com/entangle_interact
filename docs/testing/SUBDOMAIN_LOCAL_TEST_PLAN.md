# Subdomain Feature - Local Test Plan

## Test Environment
- **Server**: http://localhost:3001
- **Date**: 2025-10-25
- **Purpose**: Verify subdomain routing logic works correctly in local development

## Test Scenarios

### ✅ Test 1: Middleware Localhost Detection
**Objective**: Verify middleware skips redirects on localhost

**Steps**:
1. Navigate to `http://localhost:3001/`
2. Navigate to `http://localhost:3001/login`
3. Navigate to `http://localhost:3001/about`
4. Navigate to `http://localhost:3001/doctor/dashboard`

**Expected Result**:
- ✅ All pages should load without redirects
- ✅ No middleware redirects should occur on localhost

### ✅ Test 2: Landing Page Link - App URL Generation
**Objective**: Verify getAppUrl() generates correct URLs in local environment

**Steps**:
1. Navigate to `http://localhost:3001/`
2. Inspect "수술 가이드 시작하기" button
3. Check the `href` attribute

**Expected Result**:
- ✅ Button href should be `http://localhost:3001/consultation` (not https://app.entanglecare.com)
- ✅ Click should navigate within localhost

### ✅ Test 3: Authenticated User Redirect (Doctor)
**Objective**: Verify logged-in doctor redirects to dashboard when visiting landing page

**Steps**:
1. Log in as doctor at `http://localhost:3001/login`
   - Email: `aiden02095@gmail.com`
   - Password: `!Qwe784578`
2. After login, manually navigate to `http://localhost:3001/`

**Expected Result**:
- ✅ Should automatically redirect to `/doctor/dashboard`
- ✅ Should stay on localhost:3001 (no cross-domain redirect)

### ✅ Test 4: Authenticated User Redirect (Patient)
**Objective**: Verify logged-in patient redirects to consultation when visiting landing page

**Steps**:
1. Log in as patient at `http://localhost:3001/patient-login`
   - Patient Number: `P20251025001`
   - Birthdate: `210609` (6 digits YYMMDD)
2. After login, manually navigate to `http://localhost:3001/`

**Expected Result**:
- ✅ Should automatically redirect to `/consultation`
- ✅ Should stay on localhost:3001 (no cross-domain redirect)

### ✅ Test 5: Landing Page → Consultation Link
**Objective**: Verify landing page links work correctly

**Steps**:
1. Navigate to `http://localhost:3001/`
2. Click "수술 가이드 시작하기" button (Hero section)
3. Click "수술 가이드 시작하기" button (CTA section)

**Expected Result**:
- ✅ Both buttons should navigate to `/consultation`
- ✅ URLs should be `http://localhost:3001/consultation`

### ✅ Test 6: Public Page Links
**Objective**: Verify public page navigation works correctly

**Steps**:
1. Navigate to `http://localhost:3001/`
2. Click footer links:
   - "서비스 소개" → `/about`
   - "요금 안내" → `/pricing`
   - "FAQ" → `/faq`
   - "이용약관" → `/terms`
   - "개인정보처리방침" → `/privacy`

**Expected Result**:
- ✅ All links should work within localhost
- ✅ No cross-domain redirects

## Browser Console Checks

### Check 1: Middleware Logs
Open browser console and check for middleware logs:
```
Expected: NO middleware logs on localhost
```

### Check 2: URL Helper Logs
Check network tab for generated URLs:
```
Expected: All URLs should use http://localhost:3001
```

### Check 3: Auth State Logs
Check for auth redirect logs:
```
[authStore.checkAuth] Starting...
[authStore.checkAuth] User already authenticated
```

## Environment Variable Verification

**File**: `.env.local`

Check that these are set correctly:
```bash
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_MAIN_URL=http://localhost:3000
```

**Note**: Even though server runs on 3001, the env vars point to 3000. The URL helpers will use these values, but since we're on localhost, the middleware will skip all redirects.

## Test Execution Checklist

- [ ] Test 1: Middleware localhost detection
- [ ] Test 2: Landing page link URL generation
- [ ] Test 3: Doctor login and redirect
- [ ] Test 4: Patient login and redirect
- [ ] Test 5: Consultation link clicks
- [ ] Test 6: Public page navigation
- [ ] Browser console check for middleware logs
- [ ] Browser console check for auth logs
- [ ] Environment variable verification

## Expected Outcomes Summary

### What SHOULD Work:
✅ All pages accessible on localhost without redirects
✅ Links use localhost URLs (not production domains)
✅ Authenticated users redirect within localhost
✅ Middleware skips all redirect logic on localhost
✅ URL helpers respect local environment

### What SHOULD NOT Happen:
❌ Cross-domain redirects on localhost
❌ Production URLs (https://app.entanglecare.com) in href attributes
❌ Middleware redirect logs in console
❌ 404 errors or broken links

## Issues Found
(Document any issues discovered during testing)

### Issue 1:
**Description**:
**Steps to Reproduce**:
**Expected**:
**Actual**:
**Fix**:

---

**Test Completed**:
**Tested By**:
**Result**:
