/**
 * E2E Test: Patient Login Authentication Fix
 * Tests the complete patient registration and login flow after UX improvements
 */

import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3002';

test.describe('Patient Login Fix - E2E Tests', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
  });

  test('Doctor can register patient and view credentials modal with copy buttons', async ({ page }) => {
    // Step 1: Login as doctor
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="email"]', 'doctor@test.com');
    await page.fill('input[name="password"]', 'test1234');
    await page.click('button[type="submit"]');

    // Wait for navigation to doctor dashboard
    await page.waitForURL('**/doctor/dashboard');

    // Step 2: Navigate to patient management
    await page.goto(`${BASE_URL}/doctor/patients`);
    await page.waitForSelector('text=환자 관리');

    // Step 3: Click "환자 등록" button
    await page.click('text=+ 환자 등록');

    // Step 4: Fill patient registration form
    await page.fill('input[name="name"]', 'E2E 테스트환자');
    await page.fill('input[name="birthDate"]', '1990-05-15');
    await page.selectOption('select[name="gender"]', 'male');
    await page.fill('input[name="phoneNumber"]', '010-9999-8888');

    // Step 5: Submit form
    await page.click('button[type="submit"]');

    // Step 6: Verify credentials modal appears
    await page.waitForSelector('text=환자 등록 완료');

    // Step 7: Verify patient number format (P + 11 digits)
    const patientNumberElement = await page.locator('p.text-2xl.font-bold.text-gray-900').first();
    const patientNumber = await patientNumberElement.textContent();

    expect(patientNumber).toMatch(/^P\d{11}$/);
    expect(patientNumber).toHaveLength(12);

    // Step 8: Verify format explanation appears
    await expect(page.locator('text=P +')).toBeVisible();
    await expect(page.locator('text=(날짜)')).toBeVisible();
    await expect(page.locator('text=(순번)')).toBeVisible();

    // Step 9: Verify copy buttons exist
    const copyButtons = page.locator('button:has-text("복사")');
    await expect(copyButtons).toHaveCount(2); // One for patient number, one for password

    // Step 10: Test copy functionality
    const firstCopyButton = copyButtons.first();
    await firstCopyButton.click();

    // Verify toast notification
    await expect(page.locator('text=환자번호가 복사되었습니다')).toBeVisible();

    // Step 11: Close modal
    await page.click('button:has-text("확인")');
  });

  test('Patient login validation shows improved error messages', async ({ page }) => {
    await page.goto(`${BASE_URL}/patient-login`);

    // Test 1: Verify helper text is clear
    await expect(page.locator('text=P + 날짜 8자리 + 순번 3자리')).toBeVisible();

    // Test 2: Submit empty form
    await page.click('button:has-text("환자 로그인")');

    // Verify specific error messages
    await expect(page.locator('text=환자번호를 입력해주세요')).toBeVisible();
    await expect(page.locator('text=생년월일을 입력해주세요')).toBeVisible();

    // Test 3: Invalid patient number format (too short)
    await page.fill('input[name="patientNumber"]', 'P12345');
    await page.fill('input[name="birthDate"]', '850101');
    await page.click('button:has-text("환자 로그인")');

    // Verify detailed format error message
    const errorMessage = page.locator('text=P + 날짜(8자리) + 순번(3자리)');
    await expect(errorMessage).toBeVisible();

    // Test 4: Valid format but incorrect credentials
    await page.fill('input[name="patientNumber"]', 'P99999999999');
    await page.fill('input[name="birthDate"]', '990101');
    await page.click('button:has-text("환자 로그인")');

    // Verify authentication error
    await expect(page.locator('text=환자번호 또는 생년월일이 올바르지 않습니다')).toBeVisible();
  });

  test('Complete patient registration and login flow', async ({ page }) => {
    let patientNumber = '';
    let password = '';

    // Part 1: Doctor registers patient
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="email"]', 'doctor@test.com');
    await page.fill('input[name="password"]', 'test1234');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/doctor/dashboard');

    await page.goto(`${BASE_URL}/doctor/patients`);
    await page.click('text=+ 환자 등록');

    // Fill form with specific birthdate
    await page.fill('input[name="name"]', '완전통합테스트');
    await page.fill('input[name="birthDate"]', '1995-03-20');
    await page.selectOption('select[name="gender"]', 'female');
    await page.fill('input[name="phoneNumber"]', '010-7777-7777');
    await page.click('button[type="submit"]');

    // Wait for modal and extract credentials
    await page.waitForSelector('text=환자 등록 완료');

    const patientNumberElement = await page.locator('p.text-2xl.font-bold.text-gray-900').first();
    patientNumber = (await patientNumberElement.textContent()) || '';

    const passwordElement = await page.locator('p.text-2xl.font-bold.text-blue-600').first();
    password = (await passwordElement.textContent()) || '';

    console.log('Generated credentials:', { patientNumber, password });

    // Verify password format matches birthdate
    expect(password).toBe('950320'); // YYMMDD format

    // Close modal and logout
    await page.click('button:has-text("확인")');

    // Logout by navigating to home and clicking logout if exists
    await page.goto(BASE_URL);

    // Part 2: Patient login with generated credentials
    await page.goto(`${BASE_URL}/patient-login`);

    // Enter patient number
    await page.fill('input[name="patientNumber"]', patientNumber);

    // Enter birthdate (6 digits)
    await page.fill('input[name="birthDate"]', password);

    // Submit login
    await page.click('button:has-text("환자 로그인")');

    // Verify successful login - should redirect to consultation page
    await page.waitForURL('**/consultation', { timeout: 10000 });

    // Verify we're logged in as patient
    await expect(page).toHaveURL(/.*consultation/);
  });

  test('Patient number input validation and formatting', async ({ page }) => {
    await page.goto(`${BASE_URL}/patient-login`);

    // Test uppercase conversion
    await page.fill('input[name="patientNumber"]', 'p20251007001');
    const value = await page.inputValue('input[name="patientNumber"]');
    expect(value).toBe('P20251007001');

    // Test birthdate numeric-only input
    await page.fill('input[name="birthDate"]', 'abc123def456');
    const birthValue = await page.inputValue('input[name="birthDate"]');
    expect(birthValue).toBe('123456'); // Only numbers extracted

    // Test max length enforcement
    await page.fill('input[name="patientNumber"]', 'P123456789012345');
    const truncatedValue = await page.inputValue('input[name="patientNumber"]');
    expect(truncatedValue.length).toBeLessThanOrEqual(12);
  });

  test('Credentials modal shows warning and instructions', async ({ page }) => {
    // Login as doctor and create patient
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="email"]', 'doctor@test.com');
    await page.fill('input[name="password"]', 'test1234');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/doctor/dashboard');

    await page.goto(`${BASE_URL}/doctor/patients`);
    await page.click('text=+ 환자 등록');

    await page.fill('input[name="name"]', '지시사항테스트');
    await page.fill('input[name="birthDate"]', '1988-07-10');
    await page.selectOption('select[name="gender"]', 'male');
    await page.fill('input[name="phoneNumber"]', '010-5555-5555');
    await page.click('button[type="submit"]');

    await page.waitForSelector('text=환자 등록 완료');

    // Verify improved warning text
    await expect(page.locator('text=환자에게 위 정보를 정확히 전달해주세요')).toBeVisible();
    await expect(page.locator('text=환자번호는 P + 날짜 8자리 + 순번 3자리 (총 12자)입니다')).toBeVisible();
    await expect(page.locator('text=복사 버튼을 사용하여 정확한 정보를 전달하실 수 있습니다')).toBeVisible();
    await expect(page.locator('text=/patient-login 페이지에서 환자번호와 생년월일 6자리로 로그인합니다')).toBeVisible();
  });
});
