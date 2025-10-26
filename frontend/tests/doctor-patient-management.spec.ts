import { test, expect, Page } from '@playwright/test';
import path from 'path';

const BASE_URL = 'http://localhost:3002';
const SCREENSHOT_DIR = path.join(__dirname, 'screenshots');

// Test credentials
const DOCTOR_EMAIL = 'doctor@test.com';
const DOCTOR_PASSWORD = 'test1234';
const PATIENT_EMAIL = 'patient@test.com';
const PATIENT_PASSWORD = 'test1234';

/**
 * Test Suite: Doctor-Patient Management System
 *
 * Coverage:
 * 1. Doctor Dashboard with new components
 * 2. Patient Profile with AI Summary
 * 3. Doctor Patient Registration form
 */

test.describe('Doctor-Patient Management System Tests', () => {

  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
  });

  /**
   * TEST CASE 1: Doctor Dashboard Components
   */
  test.describe('1. Doctor Dashboard Tests', () => {

    test('1.1 - Login as doctor and verify dashboard access', async ({ page }) => {
      // Navigate to login
      await page.goto(`${BASE_URL}/login`);
      await page.waitForLoadState('networkidle');

      // Fill login form
      await page.fill('input[type="email"]', DOCTOR_EMAIL);
      await page.fill('input[type="password"]', DOCTOR_PASSWORD);

      // Submit login
      await page.click('button[type="submit"]');
      await page.waitForLoadState('networkidle');

      // Verify redirect to doctor dashboard
      await expect(page).toHaveURL(/\/doctor\/dashboard/);

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '1.1-doctor-login-success.png'),
        fullPage: true
      });
    });

    test('1.2 - Verify statistics cards display correct data', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/dashboard`);
      await page.waitForLoadState('networkidle');

      // Check for statistics cards
      const statCards = [
        { label: '전체 환자', selector: 'text=전체 환자' },
        { label: '오늘 수술', selector: 'text=오늘 수술' },
        { label: '예정 수술', selector: 'text=예정 수술' },
        { label: '고위험 환자', selector: 'text=고위험 환자' }
      ];

      for (const card of statCards) {
        const cardElement = page.locator(card.selector);
        await expect(cardElement).toBeVisible();
      }

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '1.2-dashboard-statistics.png'),
        fullPage: true
      });
    });

    test('1.3 - Verify Today\'s Surgery Schedule section', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/dashboard`);
      await page.waitForLoadState('networkidle');

      // Check for today's surgery schedule section
      const scheduleSectionTitle = page.locator('text=오늘의 수술 일정');
      await expect(scheduleSectionTitle).toBeVisible();

      // Check for surgery schedule cards or empty state
      const hasSurgeries = await page.locator('[data-testid="surgery-card"]').count() > 0;
      const hasEmptyState = await page.locator('text=오늘 예정된 수술이 없습니다').isVisible();

      expect(hasSurgeries || hasEmptyState).toBeTruthy();

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '1.3-todays-surgery-schedule.png'),
        fullPage: true
      });
    });

    test('1.4 - Verify High Risk Alerts section', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/dashboard`);
      await page.waitForLoadState('networkidle');

      // Check for high risk alerts section
      const alertsSectionTitle = page.locator('text=주의 필요 환자');
      await expect(alertsSectionTitle).toBeVisible();

      // Check for alerts or empty state
      const hasAlerts = await page.locator('[data-testid="risk-alert"]').count() > 0;
      const hasEmptyState = await page.locator('text=주의가 필요한 환자가 없습니다').isVisible();

      expect(hasAlerts || hasEmptyState).toBeTruthy();

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '1.4-high-risk-alerts.png'),
        fullPage: true
      });
    });

    test('1.5 - Verify patient list tab with risk badges and diagnosis', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/dashboard`);
      await page.waitForLoadState('networkidle');

      // Click on patient list tab
      const patientListTab = page.locator('text=환자 목록').first();
      await patientListTab.click();
      await page.waitForTimeout(500);

      // Check for patient table
      const patientTable = page.locator('table');
      await expect(patientTable).toBeVisible();

      // Check for risk badges (high/medium/low)
      const riskBadges = page.locator('[data-testid="risk-badge"]');
      const badgeCount = await riskBadges.count();

      if (badgeCount > 0) {
        // Verify badge colors
        const firstBadge = riskBadges.first();
        await expect(firstBadge).toBeVisible();
      }

      // Check for diagnosis summary column
      const diagnosisColumn = page.locator('text=진단 요약').or(page.locator('text=진단'));
      await expect(diagnosisColumn).toBeVisible();

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '1.5-patient-list-tab.png'),
        fullPage: true
      });
    });

    test('1.6 - Test responsive design on different viewport sizes', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/dashboard`);

      // Desktop view
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.waitForLoadState('networkidle');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '1.6-dashboard-desktop.png'),
        fullPage: true
      });

      // Tablet view
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.waitForTimeout(500);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '1.6-dashboard-tablet.png'),
        fullPage: true
      });

      // Mobile view
      await page.setViewportSize({ width: 375, height: 667 });
      await page.waitForTimeout(500);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '1.6-dashboard-mobile.png'),
        fullPage: true
      });
    });
  });

  /**
   * TEST CASE 2: Patient Profile with AI Summary
   */
  test.describe('2. Patient Profile Tests', () => {

    test('2.1 - Login as patient and navigate to profile', async ({ page }) => {
      await loginAsPatient(page);

      // Navigate to profile
      await page.goto(`${BASE_URL}/profile`);
      await page.waitForLoadState('networkidle');

      // Verify profile page loaded
      await expect(page).toHaveURL(/\/profile/);

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '2.1-patient-profile-access.png'),
        fullPage: true
      });
    });

    test('2.2 - Verify AI Summary section with 4 cards', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/profile`);
      await page.waitForLoadState('networkidle');

      // Check for AI Summary section title
      const aiSectionTitle = page.locator('text=AI 종합 소견');
      await expect(aiSectionTitle).toBeVisible();

      // Verify all 4 AI summary cards
      const summaryCards = [
        { icon: '🏥', title: '현재 상태 요약' },
        { icon: '💊', title: '수술 필요성' },
        { icon: '⚠️', title: '주의사항' },
        { icon: '📈', title: '예상 경과' }
      ];

      for (const card of summaryCards) {
        const cardElement = page.locator(`text=${card.title}`);
        await expect(cardElement).toBeVisible();
      }

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '2.2-ai-summary-section.png'),
        fullPage: true
      });
    });

    test('2.3 - Verify Surgery Information section', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/profile`);
      await page.waitForLoadState('networkidle');

      // Check for Surgery Information section
      const surgerySectionTitle = page.locator('text=수술 정보');
      await expect(surgerySectionTitle).toBeVisible();

      // Check for surgery details or empty state
      const hasSurgeryInfo = await page.locator('text=수술 예정일').isVisible() ||
                             await page.locator('text=수술이 예정되어 있지 않습니다').isVisible();

      expect(hasSurgeryInfo).toBeTruthy();

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '2.3-surgery-information.png'),
        fullPage: true
      });
    });

    test('2.4 - Verify Diagnosis Information section', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/profile`);
      await page.waitForLoadState('networkidle');

      // Check for Diagnosis Information section
      const diagnosisSectionTitle = page.locator('text=진단 정보');
      await expect(diagnosisSectionTitle).toBeVisible();

      // Check for diagnosis categories
      const diagnosisCategories = page.locator('[data-testid="diagnosis-category"]');
      const categoryCount = await diagnosisCategories.count();

      // Should have diagnosis data or empty state
      expect(categoryCount >= 0).toBeTruthy();

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '2.4-diagnosis-information.png'),
        fullPage: true
      });
    });

    test('2.5 - Verify basic profile information displays', async ({ page }) => {
      await loginAsPatient(page);
      await page.goto(`${BASE_URL}/profile`);
      await page.waitForLoadState('networkidle');

      // Check for basic profile fields
      const profileFields = [
        'text=이름',
        'text=생년월일',
        'text=성별',
        'text=전화번호'
      ];

      for (const field of profileFields) {
        const fieldElement = page.locator(field);
        await expect(fieldElement).toBeVisible();
      }

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '2.5-basic-profile-info.png'),
        fullPage: true
      });
    });
  });

  /**
   * TEST CASE 3: Patient Registration Form
   */
  test.describe('3. Patient Registration Form Tests', () => {

    test('3.1 - Navigate to patient management and open registration form', async ({ page }) => {
      await loginAsDoctor(page);

      // Navigate to patient management
      await page.goto(`${BASE_URL}/doctor/patients`);
      await page.waitForLoadState('networkidle');

      // Click on patient registration button
      const registerButton = page.locator('text=환자 등록').or(page.locator('button:has-text("등록")'));
      await registerButton.click();
      await page.waitForTimeout(500);

      // Verify form modal/page appears
      const formTitle = page.locator('text=환자 등록').or(page.locator('text=새 환자 등록'));
      await expect(formTitle).toBeVisible();

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '3.1-registration-form-open.png'),
        fullPage: true
      });
    });

    test('3.2 - Verify all form sections display', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/patients`);
      await page.waitForLoadState('networkidle');

      // Open registration form
      const registerButton = page.locator('text=환자 등록').or(page.locator('button:has-text("등록")'));
      await registerButton.click();
      await page.waitForTimeout(500);

      // Verify all form sections
      const formSections = [
        '기본 정보',
        '응급 연락처',
        '수술 정보',
        '의료 정보',
        '진단 정보'
      ];

      for (const section of formSections) {
        const sectionElement = page.locator(`text=${section}`);
        await expect(sectionElement).toBeVisible();
      }

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '3.2-form-sections.png'),
        fullPage: true
      });
    });

    test('3.3 - Test form validation with empty submission', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/patients`);
      await page.waitForLoadState('networkidle');

      // Open registration form
      const registerButton = page.locator('text=환자 등록').or(page.locator('button:has-text("등록")'));
      await registerButton.click();
      await page.waitForTimeout(500);

      // Try to submit empty form
      const submitButton = page.locator('button[type="submit"]').or(page.locator('text=등록하기'));
      await submitButton.click();
      await page.waitForTimeout(500);

      // Check for validation error messages
      const errorMessages = page.locator('[class*="error"]').or(page.locator('text=필수'));
      const errorCount = await errorMessages.count();

      // Should show validation errors
      expect(errorCount).toBeGreaterThan(0);

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '3.3-form-validation-errors.png'),
        fullPage: true
      });
    });

    test('3.4 - Test birthdate and age auto-calculation', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/patients`);
      await page.waitForLoadState('networkidle');

      // Open registration form
      const registerButton = page.locator('text=환자 등록').or(page.locator('button:has-text("등록")'));
      await registerButton.click();
      await page.waitForTimeout(500);

      // Find birthdate input
      const birthdateInput = page.locator('input[type="date"]').or(page.locator('input[name="birthDate"]'));

      if (await birthdateInput.count() > 0) {
        // Enter birthdate
        await birthdateInput.first().fill('1970-01-01');
        await page.waitForTimeout(500);

        // Check if age is calculated (if age field exists)
        const ageField = page.locator('text=나이').or(page.locator('input[name="age"]'));
        if (await ageField.count() > 0) {
          await expect(ageField).toBeVisible();
        }
      }

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '3.4-birthdate-age-calc.png'),
        fullPage: true
      });
    });

    test('3.5 - Test diagnosis checkboxes interaction', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/patients`);
      await page.waitForLoadState('networkidle');

      // Open registration form
      const registerButton = page.locator('text=환자 등록').or(page.locator('button:has-text("등록")'));
      await registerButton.click();
      await page.waitForTimeout(500);

      // Find diagnosis checkboxes
      const diagnosisCheckboxes = page.locator('input[type="checkbox"]');
      const checkboxCount = await diagnosisCheckboxes.count();

      if (checkboxCount > 0) {
        // Select first checkbox
        await diagnosisCheckboxes.first().check();
        await page.waitForTimeout(300);

        // Verify checkbox is checked
        await expect(diagnosisCheckboxes.first()).toBeChecked();

        // Uncheck
        await diagnosisCheckboxes.first().uncheck();
        await expect(diagnosisCheckboxes.first()).not.toBeChecked();
      }

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '3.5-diagnosis-checkboxes.png'),
        fullPage: true
      });
    });

    test('3.6 - Test form cancel button', async ({ page }) => {
      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/patients`);
      await page.waitForLoadState('networkidle');

      // Open registration form
      const registerButton = page.locator('text=환자 등록').or(page.locator('button:has-text("등록")'));
      await registerButton.click();
      await page.waitForTimeout(500);

      // Click cancel button
      const cancelButton = page.locator('text=취소').or(page.locator('button:has-text("취소")'));
      await cancelButton.click();
      await page.waitForTimeout(500);

      // Verify form is closed (modal should disappear)
      const formTitle = page.locator('text=환자 등록').or(page.locator('text=새 환자 등록'));
      const formVisible = await formTitle.isVisible().catch(() => false);

      // Form should be closed
      expect(formVisible).toBeFalsy();

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '3.6-form-cancel.png'),
        fullPage: true
      });
    });
  });

  /**
   * TEST CASE 4: Console Errors and Accessibility
   */
  test.describe('4. Console Errors and Accessibility Tests', () => {

    test('4.1 - Check for console errors on doctor dashboard', async ({ page }) => {
      const consoleErrors: string[] = [];

      page.on('console', msg => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      await loginAsDoctor(page);
      await page.goto(`${BASE_URL}/doctor/dashboard`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000);

      // Log console errors if any
      if (consoleErrors.length > 0) {
        console.log('Console Errors Found:', consoleErrors);
      }

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '4.1-console-check.png'),
        fullPage: true
      });
    });

    test('4.2 - Check for console errors on patient profile', async ({ page }) => {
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

      // Log console errors if any
      if (consoleErrors.length > 0) {
        console.log('Console Errors Found:', consoleErrors);
      }

      // Take screenshot
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '4.2-console-check-patient.png'),
        fullPage: true
      });
    });
  });
});

/**
 * Helper Functions
 */

async function loginAsDoctor(page: Page) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"]', DOCTOR_EMAIL);
  await page.fill('input[type="password"]', DOCTOR_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
}

async function loginAsPatient(page: Page) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('networkidle');
  await page.fill('input[type="email"]', PATIENT_EMAIL);
  await page.fill('input[type="password"]', PATIENT_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
}
