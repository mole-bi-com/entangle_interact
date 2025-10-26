# Frontend Migration Guide - Guided Consultation Layout

## 📋 Overview

This guide helps you apply the guided consultation layout changes to the GitHub repository's frontend. These changes implement a consistent 70/30 split layout with horizontal video/transcript division.

**Target Repository**: https://github.com/DocBridge/entangle_interactive
**Migration Date**: 2025-10-26
**Frontend Developer**: {{project_owner}}

---

## 🎯 Changes Summary

### What's Changed

- ✅ Video/transcript area now splits horizontally (video left, transcript right)
- ✅ Guided consultation videos display in left panel
- ✅ Transcript shows guided video script content
- ✅ Transcript text increased to 2x size for readability
- ✅ Layout persists across ALL video consultation stages

### What's NOT Changed

- ❌ No backend changes
- ❌ No API modifications
- ❌ No database schema changes
- ❌ No environment configuration changes

---

## 📦 Files to Migrate

### 1. Modified Files (2)

#### `frontend/components/InteractiveAvatar.tsx`

**Key Changes**:
- Line 103: Added `useGuidedConsultation()` hook
- Line 600: Changed layout from `flex-col xl:flex-row` → `flex-row`
- Line 639: Fixed transcript width to `w-[36%]`
- Lines 603-615: Connected guided videos to video player
- Lines 653-675: Made transcript tab-aware with 2x text size
- Lines 743-762: Integrated GuidedConsultationRightPanel

**Migration Steps**:
```bash
# 1. Backup current version
cp frontend/components/InteractiveAvatar.tsx frontend/components/InteractiveAvatar.tsx.backup

# 2. Copy modified version
# (Use your preferred method: git diff, manual copy, etc.)
```

#### `frontend/components/GuidedConsultation/types.ts`

**Key Changes**:
- Line 72: Added `renderMode?: 'integrated' | 'split'` prop

**Migration Steps**:
```bash
# 1. Backup current version
cp frontend/components/GuidedConsultation/types.ts frontend/components/GuidedConsultation/types.ts.backup

# 2. Add renderMode prop to GuidedConsultationProps interface
```

---

### 2. New Files (2)

#### `frontend/components/GuidedConsultation/useGuidedConsultation.ts`

**Purpose**: Custom hook for guided consultation state management

**Migration Steps**:
```bash
# Create new file with full content
# (205 lines - see GUIDED_CONSULTATION_LAYOUT.md section 1)
```

**Key Exports**:
- `useGuidedConsultation()` - Main hook function
- Returns: steps, currentStep, currentVideo, currentVideoScript, handlers, etc.

#### `frontend/components/GuidedConsultation/SplitPanels.tsx`

**Purpose**: Reusable split panel components (not used in final implementation, kept for extensibility)

**Migration Steps**:
```bash
# Create new file with full content
# (221 lines - see GUIDED_CONSULTATION_LAYOUT.md section 2)
```

**Components**:
- `GuidedConsultationLeftPanel` - Video player + transcript
- `GuidedConsultationRightPanel` - Step navigation + video selector

---

### 3. Documentation Files (1)

#### `GUIDED_CONSULTATION_LAYOUT.md`

**Purpose**: Comprehensive implementation documentation

**Migration Steps**:
```bash
# Place in project root or docs/ folder
cp GUIDED_CONSULTATION_LAYOUT.md /path/to/repo/
```

---

## 🚀 Recommended Git Workflow

### Option A: Feature Branch (Recommended)

```bash
# 1. Create feature branch
git checkout -b feature/guided-consultation-layout

# 2. Stage ONLY frontend changes
git add frontend/components/InteractiveAvatar.tsx
git add frontend/components/GuidedConsultation/types.ts
git add frontend/components/GuidedConsultation/useGuidedConsultation.ts
git add frontend/components/GuidedConsultation/SplitPanels.tsx
git add GUIDED_CONSULTATION_LAYOUT.md

# 3. Commit with descriptive message
git commit -m "$(cat <<'EOF'
feat(frontend): implement guided consultation layout with 70/30 split

- Split video/transcript horizontally in left panel (64%/36%)
- Connect guided videos to video player based on tab selection
- Display guided video script in transcript area
- Increase transcript text size to 2x for readability
- Maintain layout across all video consultation stages

New components:
- useGuidedConsultation hook for state management
- SplitPanels (GuidedConsultationLeftPanel, GuidedConsultationRightPanel)

Modified components:
- InteractiveAvatar: layout structure and guided video integration
- GuidedConsultation types: added renderMode prop

Documentation:
- GUIDED_CONSULTATION_LAYOUT.md with full implementation details

Frontend-only changes (no backend/API modifications)
EOF
)"

# 4. Push to remote
git push origin feature/guided-consultation-layout

# 5. Create Pull Request on GitHub
# Title: feat(frontend): Guided consultation layout with 70/30 split
# Body: See GUIDED_CONSULTATION_LAYOUT.md for details
```

### Option B: Direct Commit to Main (If you have write access)

```bash
# Same steps as Option A, but:
git checkout main
# ... (same add/commit steps)
git push origin main
```

---

## ✅ Testing Checklist

After applying changes, verify:

### Visual Testing

- [ ] Left panel splits horizontally (video 64%, transcript 36%)
- [ ] Right panel shows tab buttons (단계별 상담 | 대화 기록)
- [ ] Tab switching works smoothly (no layout jumps)
- [ ] Transcript text is 2x larger (24px/30px)
- [ ] No horizontal scrollbars appear

### Functional Testing

- [ ] Guided tab: Video displays guided consultation videos
- [ ] Guided tab: Transcript shows video script content
- [ ] Chat tab: Video displays chat video
- [ ] Chat tab: Transcript shows chat transcript
- [ ] Video selection updates both player and transcript
- [ ] Layout persists across IDLE → ACTIVE → DISCONNECTING states

### Responsive Testing

- [ ] Desktop (md+): 70/30 split maintained
- [ ] Video area: ~64% width
- [ ] Transcript area: 36% width
- [ ] Text scales appropriately (sm:text-3xl on larger screens)

### Edge Cases

- [ ] Empty transcript state shows placeholder text
- [ ] Long transcript content scrollable
- [ ] Video completion triggers next video correctly
- [ ] Step progression locked until videos complete

---

## 🐛 Known Issues

### 1. Next.js 15 Async Params Warning

**Issue**: Non-blocking warning in `/api/patients/[patientId]/guided-sessions`

```
Error: Route "/api/patients/[patientId]/guided-sessions" used `params.patientId`.
`params` should be awaited before using its properties.
```

**Status**: ⚠️ Cosmetic warning only (API functions correctly)

**Fix** (if needed):
```typescript
// Current
const { patientId } = params;

// Should be
const { patientId } = await params;
```

**Priority**: Low

### 2. Mobile Responsive Layout

**Status**: ⚠️ Not fully optimized for mobile devices

**Current Behavior**: Horizontal split still applies on small screens

**Recommendation** (if mobile support needed):
```typescript
<div className="flex-1 flex flex-col sm:flex-row min-h-0 bg-white">
```

**Priority**: Medium (only if mobile support is required)

---

## 📊 File Comparison

### Before → After Changes

| Component | Before | After | Key Difference |
|-----------|--------|-------|----------------|
| **InteractiveAvatar.tsx** | Responsive layout (vertical on mobile, horizontal on desktop) | Always horizontal split | Consistent layout across all screen sizes |
| **Transcript area** | `w-full xl:w-[36%]` | `w-[36%]` | Fixed 36% width |
| **Video source** | Chat video only | Tab-aware (guided OR chat) | Displays guided videos when guided tab selected |
| **Transcript content** | Chat transcript only | Tab-aware (script OR transcript) | Shows video script for guided, transcript for chat |
| **Transcript text size** | `text-sm sm:text-base` | `text-2xl sm:text-3xl` | 2x larger for readability |
| **types.ts** | No renderMode prop | `renderMode?: 'integrated' | 'split'` | Future-proofing for flexible rendering |

---

## 🔄 Rollback Plan

If issues occur after migration:

### Quick Rollback (Git)

```bash
# Revert to previous commit
git revert HEAD

# Or reset to backup
git reset --hard origin/main
```

### File-level Rollback

```bash
# Restore specific files from backup
cp frontend/components/InteractiveAvatar.tsx.backup frontend/components/InteractiveAvatar.tsx
cp frontend/components/GuidedConsultation/types.ts.backup frontend/components/GuidedConsultation/types.ts

# Remove new files
rm frontend/components/GuidedConsultation/useGuidedConsultation.ts
rm frontend/components/GuidedConsultation/SplitPanels.tsx
```

---

## 📞 Support & Questions

If you encounter issues during migration:

1. **Check Documentation**: See `GUIDED_CONSULTATION_LAYOUT.md` for detailed implementation notes
2. **Review Testing Checklist**: Ensure all items are verified
3. **Check Console Logs**: Look for React warnings or errors
4. **Compare Line Numbers**: Use `git diff` to verify exact changes

---

## 🎯 Migration Checklist

Use this checklist to track your progress:

### Pre-migration

- [ ] Backup current frontend code
- [ ] Review all file changes in this guide
- [ ] Create feature branch
- [ ] Ensure local dev server runs without errors

### Migration

- [ ] Copy `useGuidedConsultation.ts` (new file)
- [ ] Copy `SplitPanels.tsx` (new file)
- [ ] Update `InteractiveAvatar.tsx` (modified)
- [ ] Update `types.ts` (modified)
- [ ] Add `GUIDED_CONSULTATION_LAYOUT.md` (documentation)

### Post-migration

- [ ] Run local dev server (`npm run dev`)
- [ ] Complete visual testing checklist
- [ ] Complete functional testing checklist
- [ ] Verify no console errors
- [ ] Commit changes with descriptive message
- [ ] Push to GitHub repository
- [ ] Create Pull Request (if using feature branch)

### Deployment

- [ ] Merge PR after review
- [ ] Deploy to staging environment
- [ ] Verify on staging
- [ ] Deploy to production
- [ ] Monitor for issues

---

## 📚 Additional Resources

- **Main Documentation**: `GUIDED_CONSULTATION_LAYOUT.md` - Complete implementation details
- **State Management**: `useGuidedConsultation.ts` - Hook implementation
- **Component Structure**: `SplitPanels.tsx` - Reusable panel components
- **Type Definitions**: `types.ts` - TypeScript interfaces

---

**Document Version**: 1.0.0
**Last Updated**: 2025-10-26
**Maintainer**: Frontend Team

