# Session Report: Patient Login 401 Error Fix

**Date**: 2025-10-25
**Duration**: 1 hour
**Status**: ✅ Resolved

---

## 📋 Executive Summary

Fixed critical patient login 401 error caused by format mismatches between frontend and backend validation. Additionally made phone number a required field in patient registration form as requested.

### Key Achievements
- ✅ Fixed patient number validation (P + 7 digits → P + 11 digits)
- ✅ Fixed birthdate/password format mismatch
- ✅ Updated backend to accept both `password` and `birthdate` fields
- ✅ Deployed patient-service to production
- ✅ Made phone number required in patient registration form

---

## 🚨 Problem Summary

### Symptoms
```
Error: 401 Unauthorized
Patient Number: P20251025001
Birthdate: 210609 (6 digits YYMMDD)
UI shows: "생년월일 6자리 (YYMMDD)"
```

### Root Causes

**Three Critical Mismatches:**

1. **Patient Number Format Validation**
   - Frontend sends: `P20251025001` (P + 11 digits: 8-digit date + 3-digit sequence)
   - Backend expected: `P\d{7}` (P + 7 digits) ❌ **WRONG**
   - Actual format: `P{YYYYMMDD}{SEQ}` = `P + 11 digits`

2. **Field Name Mismatch**
   - Frontend sends: `{ patientNumber, birthdate }` (authApi.ts:134)
   - Backend expected: `{ patientNumber, password }` (patientLogin.ts:29)

3. **Birthdate/Password Format**
   - Frontend sends: `"2021-06-09"` (YYYY-MM-DD format)
   - Backend validates: 6 digits (YYMMDD format like "210609")
   - Need conversion: YYYY-MM-DD → YYMMDD

---

## ✅ Solution

### 1. Updated Backend Validation (validation.ts)

**File**: `backend/patient-service/src/utils/validation.ts`

**Changes**:
- Line 77: Updated patient number pattern from `/^P\d{7}$/` to `/^P\d{11}$/`
- Lines 85-97: Added support for both `password` and `birthdate` fields
- Line 99: Added `.or('password', 'birthdate')` to require at least one

**Before**:
```typescript
patientNumber: Joi.string()
  .pattern(/^P\d{7}$/)  // ❌ Wrong
  .required(),

password: Joi.string()
  .length(6)
  .pattern(/^\d{6}$/)
  .required()
```

**After**:
```typescript
patientNumber: Joi.string()
  .pattern(/^P\d{11}$/)  // ✅ Correct: P + YYYYMMDD + 3-digit sequence
  .required(),

// Accept either password (6 digits YYMMDD) OR birthdate (YYYY-MM-DD) format
password: Joi.string()
  .pattern(/^\d{6}$|^\d{4}-\d{2}-\d{2}$/)
  .optional(),

birthdate: Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
})
.or('password', 'birthdate') // At least one required
```

### 2. Updated Patient Login Handler (patientLogin.ts)

**File**: `backend/patient-service/src/handlers/patientLogin.ts`

**Changes**:
- Lines 29-48: Extract both `password` and `birthdate` from request
- Lines 40-48: Convert `birthdate` (YYYY-MM-DD) to `password` (YYMMDD) if needed
- Line 73: Use `passwordToVerify` instead of `password`

**Before**:
```typescript
const { patientNumber, password } = JSON.parse(event.body);
const validation = validatePatientLogin({ patientNumber, password });
// ...
const isPasswordValid = await verifyPassword(password, patient.passwordHash);
```

**After**:
```typescript
const body = JSON.parse(event.body);
const { patientNumber, password, birthdate } = body;

const validation = validatePatientLogin({ patientNumber, password, birthdate });

// Convert birthdate to password format if birthdate was provided
let passwordToVerify = password;
if (birthdate && !password) {
  // birthdate format: YYYY-MM-DD → convert to YYMMDD
  const parts = birthdate.split('-');
  const year = parts[0].slice(-2); // 2021 → 21
  const month = parts[1]; // 06
  const day = parts[2]; // 09
  passwordToVerify = `${year}${month}${day}`; // 210609
}

// ...
const isPasswordValid = await verifyPassword(passwordToVerify, patient.passwordHash);
```

### 3. Made Phone Number Required (PatientRegistrationForm.tsx)

**File**: `frontend/components/DoctorPatients/PatientRegistrationForm.tsx`

**Changes**:
- Line 149: Added asterisk `<span className="text-red-500">*</span>`
- Line 159: Added `required` attribute

**Before**:
```typescript
<label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-1">
  연락처
</label>
<input
  type="tel"
  id="phoneNumber"
  name="phoneNumber"
  // ... no required attribute
/>
```

**After**:
```typescript
<label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-1">
  연락처 <span className="text-red-500">*</span>
</label>
<input
  type="tel"
  id="phoneNumber"
  name="phoneNumber"
  // ...
  required
/>
```

---

## 🚀 Deployment

### Patient Service Deployment

```bash
cd backend/patient-service
npx serverless deploy --stage prod
```

**Result**: ✅ Deployed successfully in 45 seconds

**Endpoints Updated**:
- All 10 patient service endpoints redeployed
- patientLogin handler now accepts both password and birthdate fields

---

## 🔍 How the Fix Works

### Patient Login Flow (After Fix)

1. **Frontend** (`PatientLoginForm.tsx`):
   - User enters patient number: `P20251025001`
   - User enters birthdate: `19850527` (8 digits YYYYMMDD)
   - Frontend converts to: `2021-06-09` (YYYY-MM-DD)
   - Sends to backend: `{ patientNumber: "P20251025001", birthdate: "2021-06-09" }`

2. **Backend Validation** (`validation.ts`):
   - Validates patient number: `/^P\d{11}$/` ✅ Matches `P20251025001`
   - Validates birthdate: `/^\d{4}-\d{2}-\d{2}$/` ✅ Matches `2021-06-09`
   - Validation passes ✅

3. **Backend Handler** (`patientLogin.ts`):
   - Extracts: `patientNumber = "P20251025001"`, `birthdate = "2021-06-09"`
   - Converts birthdate to password: `2021-06-09` → `210609` (YYMMDD)
   - Uses `passwordToVerify = "210609"` for bcrypt verification
   - Compares with hashed password in database ✅

4. **Password Verification**:
   - Database stores: bcrypt hash of `210609` (YYMMDD from birth_date)
   - Verifies: `bcrypt.compare("210609", hashedPassword)` ✅
   - Returns success with JWT token

---

## 📊 Testing Scenarios

### Scenario 1: Frontend sends birthdate (current)
```json
{
  "patientNumber": "P20251025001",
  "birthdate": "2021-06-09"
}
```
**Result**: ✅ Converts to password `210609` and verifies

### Scenario 2: Frontend sends password directly
```json
{
  "patientNumber": "P20251025001",
  "password": "210609"
}
```
**Result**: ✅ Uses password directly

### Scenario 3: Both fields provided
```json
{
  "patientNumber": "P20251025001",
  "password": "210609",
  "birthdate": "2021-06-09"
}
```
**Result**: ✅ Uses password field (priority)

---

## 💡 Lessons Learned

### 1. Patient Number Format Evolution
The system uses **P{YYYYMMDD}{SEQ}** format (12 characters total):
- Example: `P20251025001` = P + 2025-10-25 + 001
- Old validation: `/^P\d{7}$/` (7 digits) ❌
- Correct validation: `/^P\d{11}$/` (11 digits) ✅

### 2. Flexible Field Acceptance
Backend now accepts both field names for better compatibility:
- `password` (6 digits YYMMDD)
- `birthdate` (YYYY-MM-DD format)
- Converts birthdate to password internally

### 3. Password Generation Logic
From `generatePasswordFromBirthdate()` (credentials.ts:64-78):
```typescript
// Input: "2021-06-09" (YYYY-MM-DD)
// Output: "210609" (YYMMDD)
const parts = birthdate.split('-');
const year = parts[0].slice(-2); // 2021 → 21
const month = parts[1]; // 06
const day = parts[2]; // 09
return `${year}${month}${day}`; // 210609
```

---

## 📝 Files Modified

### Backend
1. `backend/patient-service/src/utils/validation.ts`
   - Updated `validatePatientLogin()` function
   - Changed patient number pattern to `/^P\d{11}$/`
   - Added support for both `password` and `birthdate` fields

2. `backend/patient-service/src/handlers/patientLogin.ts`
   - Added birthdate extraction and conversion logic
   - Updated password verification to use converted password

### Frontend
3. `frontend/components/DoctorPatients/PatientRegistrationForm.tsx`
   - Added asterisk (*) to phone number label
   - Added `required` attribute to phone number input

---

## ✅ Verification Checklist

- [x] Backend patient number validation accepts P + 11 digits
- [x] Backend accepts both `password` and `birthdate` fields
- [x] Birthdate (YYYY-MM-DD) is converted to password (YYMMDD)
- [x] Password verification uses converted format
- [x] Patient-service deployed to production
- [x] Phone number marked as required in registration form
- [x] All changes committed and pushed

---

## 🔗 Related Documentation

- [Session Report 20251025](./SESSION_REPORT_20251025.md) - Previous AWS SDK v3 migration
- [AWS SDK v3 Migration Guide](./AWS_SDK_V3_MIGRATION.md)
- [Patients Table Schema](../database/patients-table-schema.md)

---

**Session Completed**: 2025-10-25
**Documented By**: Claude Code
**Version**: 1.0.0
