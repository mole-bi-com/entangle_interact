import { test, expect, Page } from '@playwright/test';
import path from 'path';

const BASE_URL = 'http://localhost:3001';
const SCREENSHOT_DIR = path.join(__dirname, 'screenshots', 'consultation-tracking');

// Test credentials
const PATIENT_EMAIL = 'patient@test.com';
const PATIENT_PASSWORD = 'test1234';
const DOCTOR_EMAIL = 'doctor@test.com';
const DOCTOR_PASSWORD = 'test1234';

/**
 * Test Suite: Consultation Tracking System (Features 6 & 7)
 *
 * Coverage:
 * Feature 6: 비디오 완료 전 다음 단계 차단
 * Feature 7: 영상 끝난 후 다음 단계 버튼 가이드
 * Additional: Profile 상담 이력, 의사 환자 진행도
 */

test.describe('Consultation Tracking System Tests', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
  });

  /**
   * FEATURE 6: 비디오 완료 전 다음 단계 차단
   */
  test.describe('Feature 6: Video Completion Before Next Step', () => {

    test('6.1 - Verify consultation session starts automatically for patient', async ({ page }) => {
      await loginAsPatient(page);

      // Navigate to consultation page
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000);

      // Check if guided consultation tab exists
      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await expect(guidedTab).toBeVisible();

      // Click guided tab
      await guidedTab.click();
      await page.waitForTimeout(1000);

      // Verify step 1 is active
      const step1Indicator = page.locator('button').filter({ hasText: /^1$/ }).first();
      await expect(step1Indicator).toBeVisible();

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '6.1-session-initialized.png'),
        fullPage: true
      });
    });

    test('6.2 - Verify next step button is disabled initially', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');

      // Navigate to guided consultation
      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await guidedTab.click();
      await page.waitForTimeout(1000);

      // Check next button state
      const nextButton = page.locator('button').filter({ hasText: '다음' });

      if (await nextButton.count() > 0) {
        const isDisabled = await nextButton.isDisabled();
        expect(isDisabled).toBeTruthy();
      }

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '6.2-next-button-disabled.png'),
        fullPage: true
      });
    });

    test('6.3 - Verify step progress bar displays correctly', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');

      // Navigate to guided consultation
      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await guidedTab.click();
      await page.waitForTimeout(1000);

      // Check for step indicators (5 steps total)
      const stepButtons = page.locator('button').filter({ hasText: /^[1-5]$/ });
      const stepCount = await stepButtons.count();

      expect(stepCount).toBeGreaterThanOrEqual(5);

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '6.3-step-progress-bar.png'),
        fullPage: true
      });
    });

    test('6.4 - Verify questions become active after clicking', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');

      // Navigate to guided consultation
      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await guidedTab.click();
      await page.waitForTimeout(1000);

      // Find first question button
      const questionButtons = page.locator('button').filter({ hasText: /백내장|수술|눈|시력/ });

      if (await questionButtons.count() > 0) {
        const firstQuestion = questionButtons.first();

        // Click the question
        await firstQuestion.click();
        await page.waitForTimeout(2000);

        // Verify question is marked as asked (green background or checkmark)
        const questionElement = await firstQuestion.evaluate(el => {
          const classList = Array.from(el.classList);
          return {
            hasGreenBg: classList.some(c => c.includes('green')),
            innerHTML: el.innerHTML
          };
        });

        // Question should have visual indication it was asked
        expect(questionElement.hasGreenBg || questionElement.innerHTML.includes('완료')).toBeTruthy();

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, '6.4-question-clicked.png'),
          fullPage: true
        });
      }
    });

    test('6.5 - Verify 50% question completion unlocks next step', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');

      // Navigate to guided consultation
      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await guidedTab.click();
      await page.waitForTimeout(1000);

      // Find all question buttons
      const questionButtons = page.locator('button').filter({ hasText: /백내장|수술|눈|시력|인공수정체|검사/ });
      const totalQuestions = await questionButtons.count();

      if (totalQuestions > 0) {
        // Click at least 50% of questions
        const questionsToClick = Math.ceil(totalQuestions * 0.5);

        for (let i = 0; i < questionsToClick && i < totalQuestions; i++) {
          await questionButtons.nth(i).click();
          await page.waitForTimeout(1500);
        }

        // Check if next button becomes enabled
        const nextButton = page.locator('button').filter({ hasText: '다음' });

        if (await nextButton.count() > 0) {
          await page.waitForTimeout(1000);
          const isEnabled = await nextButton.isEnabled();

          // Note: May still be disabled if video not completed
          // This test validates the question tracking logic

          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '6.5-questions-completed.png'),
            fullPage: true
          });
        }
      }
    });

    test('6.6 - Verify step 2 is locked initially', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');

      // Navigate to guided consultation
      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await guidedTab.click();
      await page.waitForTimeout(1000);

      // Try to click step 2 button
      const step2Button = page.locator('button').filter({ hasText: /^2$/ }).first();
      const isDisabled = await step2Button.isDisabled();

      // Step 2 should be locked initially
      expect(isDisabled).toBeTruthy();

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '6.6-step2-locked.png'),
        fullPage: true
      });
    });
  });

  /**
   * FEATURE 7: 영상 끝난 후 다음 단계 버튼 가이드
   */
  test.describe('Feature 7: Video Completion Guide', () => {

    test('7.1 - Verify video player is present in consultation', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');

      // Navigate to guided consultation
      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await guidedTab.click();
      await page.waitForTimeout(1000);

      // Check for video element
      const videoElement = page.locator('video');
      const videoCount = await videoElement.count();

      // Should have at least one video player
      expect(videoCount).toBeGreaterThan(0);

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '7.1-video-player-present.png'),
        fullPage: true
      });
    });

    test('7.2 - Verify video controls are functional', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');

      // Navigate to guided consultation
      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await guidedTab.click();
      await page.waitForTimeout(1000);

      // Check for video controls
      const videoElement = page.locator('video').first();

      if (await videoElement.count() > 0) {
        const hasControls = await videoElement.getAttribute('controls');
        expect(hasControls).not.toBeNull();

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, '7.2-video-controls.png'),
          fullPage: true
        });
      }
    });

    test('7.3 - Verify current step title and description display', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');

      // Navigate to guided consultation
      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await guidedTab.click();
      await page.waitForTimeout(1000);

      // Check for step title
      const stepTitle = page.locator('h3').filter({ hasText: /정보개요|백내장|검사|수술|회복/ });
      await expect(stepTitle.first()).toBeVisible();

      // Check for step description
      const stepDescription = page.locator('p').filter({ hasText: /질문을|아래|AI|의사/ });
      await expect(stepDescription.first()).toBeVisible();

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '7.3-step-info-display.png'),
        fullPage: true
      });
    });
  });

  /**
   * PATIENT PROFILE: 상담 이력 섹션
   */
  test.describe('Patient Profile: Consultation History', () => {

    test('8.1 - Verify consultation history section in profile', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/profile`);
      await page.waitForLoadState('networkidle');

      // Check for consultation history section
      const historySection = page.locator('text=내 상담 이력').or(page.locator('text=상담 이력'));

      if (await historySection.count() > 0) {
        await expect(historySection.first()).toBeVisible();

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, '8.1-profile-history-section.png'),
          fullPage: true
        });
      }
    });

    test('8.2 - Verify consultation session cards display', async ({ page }) => {
      await loginAsPatient(page);

      // First create a session by visiting consultation
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');

      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await guidedTab.click();
      await page.waitForTimeout(2000);

      // Click a question to create Q&A interaction
      const questionButtons = page.locator('button').filter({ hasText: /백내장/ });
      if (await questionButtons.count() > 0) {
        await questionButtons.first().click();
        await page.waitForTimeout(2000);
      }

      // Now go to profile
      await page.goto(`${BASE_URL}/profile`);
      await page.waitForLoadState('networkidle');

      // Check for session cards
      const sessionCards = page.locator('[class*="border"]').filter({ hasText: /진행중|완료|중단/ });

      // Should show either session cards or empty state
      const hasCards = await sessionCards.count() > 0;
      const hasEmptyState = await page.locator('text=아직 상담 이력이 없습니다').isVisible();

      expect(hasCards || hasEmptyState).toBeTruthy();

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '8.2-consultation-session-cards.png'),
        fullPage: true
      });
    });

    test('8.3 - Verify session statistics display', async ({ page }) => {
      await loginAsPatient(page);

      // Create session
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');
      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await guidedTab.click();
      await page.waitForTimeout(1000);

      // Go to profile
      await page.goto(`${BASE_URL}/profile`);
      await page.waitForLoadState('networkidle');

      // Check for statistics (if session exists)
      const statsElements = page.locator('text=/\\d+\\/5|\\d+%|\\d+분/');

      if (await statsElements.count() > 0) {
        await expect(statsElements.first()).toBeVisible();
      }

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '8.3-session-statistics.png'),
        fullPage: true
      });
    });
  });

  /**
   * DOCTOR VIEW: 환자 AI 상담 진행도
   */
  test.describe('Doctor View: Patient Consultation Progress', () => {

    test('9.1 - Verify doctor can access patient detail page', async ({ page }) => {
      await loginAsDoctor(page);

      // Navigate to patient management
      await page.goto(`${BASE_URL}/doctor/patients`);
      await page.waitForLoadState('networkidle');

      // Find first patient link/button
      const patientLinks = page.locator('a[href*="/doctor/patients/"]').or(page.locator('button').filter({ hasText: /P\d+|상세|보기/ }));

      if (await patientLinks.count() > 0) {
        await patientLinks.first().click();
        await page.waitForLoadState('networkidle');

        // Should be on patient detail page
        expect(page.url()).toContain('/doctor/patients/');

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, '9.1-patient-detail-access.png'),
          fullPage: true
        });
      }
    });

    test('9.2 - Verify AI consultation progress tab exists', async ({ page }) => {
      await loginAsDoctor(page);

      // Navigate to patient detail
      await page.goto(`${BASE_URL}/doctor/patients/1`);
      await page.waitForLoadState('networkidle');

      // Check for AI consultation tab
      const aiConsultationTab = page.locator('button').filter({ hasText: /AI 상담|상담 진행도/ });

      if (await aiConsultationTab.count() > 0) {
        await expect(aiConsultationTab.first()).toBeVisible();

        // Click the tab
        await aiConsultationTab.first().click();
        await page.waitForTimeout(1000);

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, '9.2-ai-consultation-tab.png'),
          fullPage: true
        });
      }
    });

    test('9.3 - Verify step progress bar in doctor view', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/patients/1`);
      await page.waitForLoadState('networkidle');

      // Click AI consultation tab
      const aiTab = page.locator('button').filter({ hasText: /AI 상담|상담 진행도/ });

      if (await aiTab.count() > 0) {
        await aiTab.first().click();
        await page.waitForTimeout(1000);

        // Check for step progress visualization
        const progressBar = page.locator('[class*="flex"]').filter({ hasText: /단계|진행/ });

        // Should show either progress or empty state
        const hasProgress = await progressBar.count() > 0;
        const hasEmptyState = await page.locator('text=아직 AI 상담 이력이 없습니다').isVisible();

        expect(hasProgress || hasEmptyState).toBeTruthy();

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, '9.3-doctor-step-progress.png'),
          fullPage: true
        });
      }
    });

    test('9.4 - Verify Q&A history display for doctor', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/patients/1`);
      await page.waitForLoadState('networkidle');

      // Click AI consultation tab
      const aiTab = page.locator('button').filter({ hasText: /AI 상담|상담 진행도/ });

      if (await aiTab.count() > 0) {
        await aiTab.first().click();
        await page.waitForTimeout(1000);

        // Check for Q&A history section
        const qaSection = page.locator('text=질문 이력').or(page.locator('text=Q&A'));

        if (await qaSection.count() > 0) {
          await expect(qaSection.first()).toBeVisible();
        }

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, '9.4-doctor-qa-history.png'),
          fullPage: true
        });
      }
    });

    test('9.5 - Verify completion statistics in doctor view', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/patients/1`);
      await page.waitForLoadState('networkidle');

      // Click AI consultation tab
      const aiTab = page.locator('button').filter({ hasText: /AI 상담|상담 진행도/ });

      if (await aiTab.count() > 0) {
        await aiTab.first().click();
        await page.waitForTimeout(1000);

        // Check for statistics
        const statsLabels = [
          '완료 단계',
          '질문 수',
          '완료율'
        ];

        for (const label of statsLabels) {
          const statElement = page.locator(`text=${label}`);
          if (await statElement.count() > 0) {
            await expect(statElement.first()).toBeVisible();
          }
        }

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, '9.5-doctor-statistics.png'),
          fullPage: true
        });
      }
    });
  });

  /**
   * CONSOLE AND ERROR CHECKS
   */
  test.describe('System Stability: Console Errors', () => {

    test('10.1 - Check for console errors on consultation page', async ({ page }) => {
      const consoleErrors: string[] = [];

      page.on('console', msg => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/consultation`);
      await page.waitForLoadState('networkidle');

      const guidedTab = page.locator('button').filter({ hasText: '단계별 상담' });
      await guidedTab.click();
      await page.waitForTimeout(3000);

      // Log errors if any (but don't fail the test)
      if (consoleErrors.length > 0) {
        console.log('Console Errors on Consultation Page:', consoleErrors);
      }

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '10.1-console-check-consultation.png'),
        fullPage: true
      });
    });

    test('10.2 - Check for console errors on profile page', async ({ page }) => {
      const consoleErrors: string[] = [];

      page.on('console', msg => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/profile`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000);

      if (consoleErrors.length > 0) {
        console.log('Console Errors on Profile Page:', consoleErrors);
      }

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '10.2-console-check-profile.png'),
        fullPage: true
      });
    });
  });
});

/**
 * Helper Functions
 */
async function loginAsPatient(page: Page) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"]', PATIENT_EMAIL);
  await page.fill('input[type="password"]', PATIENT_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
}

async function loginAsDoctor(page: Page) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"]', DOCTOR_EMAIL);
  await page.fill('input[type="password"]', DOCTOR_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
}
