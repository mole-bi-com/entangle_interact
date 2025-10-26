# Known Issues

**Last Updated**: 2025-10-19
**Maintainer**: Entangle Platform Team

---

## Active Issues

### No Active Issues

All previously reported issues have been resolved and deployed to production.

---

## Recently Resolved Issues

### AI Summary Generation - Auto-generation Implementation ✅

**Status**: Fixed - Deployed to Production
**Fixed Date**: 2025-10-11
**Affected Service**: `patient-service` Lambda function

**Resolution**:
- Added `node-fetch@2.7.0` to dependencies
- Implemented fire-and-forget AI summary generation
- Auto-triggers on patient registration
- Using GPT-5 model for medical content

**Related Files**: `backend/patient-service/handler.js`

---

### Consultation Session ID Mismatch ✅

**Status**: Fixed
**Fixed Date**: 2025-10-11

**Resolution**:
- Changed session creation to use `patientNumber` as primary ID
- Added backwards compatibility for `userId` lookup
- Updated files: `GuidedConsultationTabView.tsx`, `authStore.ts`

---

### User ID Not Found Error ✅

**Status**: Fixed
**Fixed Date**: 2025-10-11

**Resolution**:
- Added safe fallback: `user.userId || user.email`
- Added warning toast instead of error throw
- Updated file: `frontend/app/profile/page.tsx`

---

## Testing Procedures

### Clear Consultation Session Data

If consultation progress is not syncing correctly:

1. Open Browser DevTools (F12)
2. Go to Application → Local Storage
3. Find key: `consultation-storage`
4. Delete the key
5. Refresh page and re-login
6. Start new consultation session

---

## Reporting New Issues

If you encounter a bug:

1. Check if it's listed in resolved issues above
2. Follow testing procedures to rule out cache issues
3. Document the issue with:
   - Steps to reproduce
   - Expected vs actual behavior
   - Browser/environment details
   - Screenshots if applicable
4. Create a GitHub issue or contact the dev team

---

**Historical Issues**: See `docs/archive/` for detailed reports of resolved issues.
