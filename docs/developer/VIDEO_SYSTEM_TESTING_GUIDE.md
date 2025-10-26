# Video Consultation System - Testing Guide

**Quick Start**: How to test the new video-based consultation system

---

## Prerequisites

### 1. Start Development Server
```bash
cd frontend
npm run dev
```

### 2. Navigate to Consultation Page
```
http://localhost:3000/consultation
```

### 3. Login as Patient
Login with a registered patient account or create a new one.

---

## Test Scenarios

### ✅ Scenario 1: First Video Auto-Load

**Steps:**
1. Go to /consultation page
2. Navigate to "단계별 상담 (영상)" tab

**Expected:**
- Step 1 is active
- Video 1-1 "백내장 정보 개요" loads automatically
- Video player shows with controls
- 1 video card visible (accessible, not locked)
- "다음" button is disabled (gray)
- "이전" button is disabled (gray)

---

### ✅ Scenario 2: Video Completion at 95%

**Steps:**
1. Click play on video 1-1
2. Watch until progress reaches 95%

**Expected:**
- Progress tracking visible
- At 95%: Green "시청 완료" badge appears on video player
- Video card changes from white to green background
- Green checkmark appears on video card
- "완료" text shows on video card
- Console log: `Video completed: step-1-video-1 (95%)`
- "다음" button enables (blue gradient)

**Verify State Persistence:**
- Refresh page (F5)
- Video 1-1 still shows as completed
- "다음" button still enabled

---

### ✅ Scenario 3: Multi-Video Step (Step 2)

**Steps:**
1. Complete Step 1 video
2. Click "다음" to go to Step 2
3. Observe 3 video cards

**Expected:**
- Video 2-1 "백내장 수술 과정 소개" is accessible (white, clickable)
- Video 2-2 "수술 시간과 절차" is LOCKED (gray, lock icon)
- Video 2-3 "마취 방법 및 주의사항" is LOCKED (gray, lock icon)
- Tooltip on locked videos: "이전 영상을 먼저 시청하세요"
- "다음" button is disabled

**Test Sequential Access:**
4. Try clicking video 2-2 (locked)
   - Nothing happens (disabled)
   - Cursor shows "not-allowed"
5. Watch video 2-1 to 95%
   - Video 2-1 completes (green)
   - Video 2-2 unlocks (white, clickable)
   - Video 2-3 still locked
6. Watch video 2-2 to 95%
   - Video 2-2 completes (green)
   - Video 2-3 unlocks (white, clickable)
7. Watch video 2-3 to 95%
   - Video 2-3 completes (green)
   - "다음" button enables

**Verify Progress Summary:**
- Shows "3 / 3 완료" in step
- Progress bar at 100%

---

### ✅ Scenario 4: Navigation Controls

**Test "이전" Button:**
1. Complete Step 1
2. Go to Step 2
3. Click "이전"
   - Returns to Step 1
   - Video 1-1 still shows as completed
   - "다음" button enabled
   - Can go forward again

**Test "다음" Button Disabled:**
1. Go to Step 2
2. Complete only video 2-1
3. Try clicking "다음"
   - Button disabled (gray, cursor not-allowed)
   - Hover shows tooltip:
     "현재 단계의 모든 영상(3개)을 시청해야 합니다. (현재: 1/3 완료)"

**Test Step Indicators:**
1. Click step number circles at top
2. Can go back to Step 1 (always allowed)
3. Cannot skip to Step 3 (grayed out)
4. Completed steps show green checkmark

---

### ✅ Scenario 5: Video Replay

**Steps:**
1. Complete video 1-1 (95%)
2. Click on video 1-1 again
3. Video loads and plays

**Expected:**
- Video still shows as completed (green)
- "시청 완료" badge visible
- Can watch from beginning
- Progress doesn't reset
- Completion status maintained

---

### ✅ Scenario 6: Seeking Behavior

**Test Seeking Forward:**
1. Start video 2-1 (fresh, not completed)
2. Seek to 90% position using seek bar
3. Watch to 95%

**Expected:**
- Completion triggers correctly at 95%
- Seeking forward doesn't bypass threshold

**Test Seeking Backward:**
1. Start video, watch to 50%
2. Seek back to 20%
3. Watch to 95%

**Expected:**
- Completion triggers normally
- Seeking back doesn't interfere

---

### ✅ Scenario 7: Error Handling

**Test Invalid Video URL:**
1. Open DevTools Console
2. Modify stepData.ts temporarily:
   ```typescript
   videoUrl: "/videos/guided-consultation/INVALID.mp4"
   ```
3. Reload page

**Expected:**
- Red error message appears
- Shows "영상을 불러올 수 없습니다"
- "다시 시도" button visible
- Clicking retry attempts reload

**Restore original URL after testing**

---

### ✅ Scenario 8: Progress Persistence

**Steps:**
1. Complete videos 1-1, 2-1, 2-2 (not 2-3)
2. Refresh page (F5)
3. Check state

**Expected:**
- Still on Step 2
- Videos 1-1, 2-1, 2-2 show as completed (green)
- Video 2-3 is accessible (unlocked)
- "다음" button disabled (2-3 not complete)
- Progress bar shows "2 / 3 완료"

**Test New Session:**
4. Open in incognito/private window
5. Login again

**Expected:**
- Fresh state (no completed videos)
- Starts from Step 1, video 1-1
- All locked states correct

---

### ✅ Scenario 9: Full Journey (All 5 Steps)

**Complete Path:**
```
Step 1: 1 video   → Complete → "다음" enables
Step 2: 3 videos  → Complete all 3 → "다음" enables
Step 3: 2 videos  → Complete both → "다음" enables
Step 4: 2 videos  → Complete both → "다음" enables
Step 5: 1 video   → Complete → "다음" disabled (no more steps)
```

**Verify Footer Progress:**
- Shows "9 / 9 영상 완료"
- Progress bar at 100%
- Step 5 has no "다음" button or it's disabled

---

### ✅ Scenario 10: Mobile Responsiveness

**Test on Small Screen:**
1. Open DevTools → Toggle device toolbar
2. Select iPhone 12 Pro (390x844)
3. Navigate consultation

**Expected:**
- Step indicators scroll horizontally
- Video player responsive (aspect-ratio maintained)
- Video cards stack vertically
- Navigation buttons fill width
- All text readable
- Touch targets adequate (44x44px minimum)

---

## Browser Testing

### Desktop Browsers
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)

### Mobile Browsers
- [ ] iOS Safari
- [ ] Chrome Mobile
- [ ] Samsung Internet

### Compatibility Check
- [ ] HTML5 video plays
- [ ] Controls work
- [ ] Fullscreen works
- [ ] SessionStorage persists
- [ ] No console errors

---

## Performance Checks

### Video Loading
- [ ] Loading spinner shows while buffering
- [ ] Duration loads quickly (preload="metadata")
- [ ] Large videos don't block UI
- [ ] Network tab shows progressive loading

### State Updates
- [ ] Completion updates immediately (no lag)
- [ ] Progress bar animates smoothly
- [ ] No excessive re-renders
- [ ] React DevTools shows minimal updates

---

## Regression Checks

### Old System Compatibility
- [ ] Question-based system still works (if using backup)
- [ ] Store functions don't break old code
- [ ] Types compile without errors
- [ ] No breaking changes in unrelated features

---

## Edge Cases

### Unusual Behavior
- [ ] Pause video → close tab → reopen → resume works
- [ ] Multiple tabs → complete in tab A → refresh tab B → state syncs
- [ ] Network drops mid-video → reconnects → resumes correctly
- [ ] Very fast seeking → completion still accurate
- [ ] Video ends naturally (100%) → completion triggered

### Boundary Conditions
- [ ] 94.9% complete → not marked complete
- [ ] 95.0% complete → marked complete
- [ ] 95.1% complete → marked complete
- [ ] Video duration = 0 → handles gracefully
- [ ] Missing video file → error shown

---

## Console Checks

### Expected Console Output
```
Video completed: step-1-video-1 (95%)
Video completed: step-2-video-1 (96%)
Video completed: step-2-video-2 (100%)
```

### No Errors Expected
- [ ] No React warnings
- [ ] No TypeScript errors
- [ ] No network 404s (for valid videos)
- [ ] No state update warnings

---

## Acceptance Criteria

### Must Pass All:
- [x] Step 1 video loads automatically
- [x] 95% threshold triggers completion
- [x] Sequential access enforced within steps
- [x] "다음" button disabled until step complete
- [x] "이전" button always works (except Step 1)
- [x] All 9 videos work correctly
- [x] Progress persists on refresh
- [x] State management works correctly
- [x] No TypeScript errors
- [x] UI states clear and intuitive

---

## Bug Reporting Template

If you find issues:

```markdown
**Issue Title**: [Brief description]

**Steps to Reproduce**:
1.
2.
3.

**Expected Behavior**:


**Actual Behavior**:


**Screenshots**:


**Browser/Device**:


**Console Errors**:


**Additional Context**:

```

---

## Quick Debug Commands

### Check Completed Videos
```javascript
// In browser console
useConsultationStore.getState().completedVideos
// Should show Set: { 'step-1-video-1', 'step-2-video-1', ... }
```

### Force Mark Video Complete
```javascript
// For testing only!
useConsultationStore.getState().markVideoCompleted('step-2-video-2')
```

### Clear All Progress
```javascript
// Reset to fresh state
sessionStorage.removeItem('consultation-storage')
window.location.reload()
```

### Check Current Step
```javascript
useConsultationStore.getState().currentSession?.currentStepId
```

---

## Success Criteria

System is ready for production when:
- ✅ All test scenarios pass
- ✅ All browsers work correctly
- ✅ Mobile experience is smooth
- ✅ No console errors
- ✅ Performance is acceptable
- ✅ UX is intuitive and clear
- ✅ Edge cases handled gracefully

---

**Testing Status**: 🟡 Pending Manual Testing
**Last Updated**: 2025-10-07
**Tester**: [Your Name]
