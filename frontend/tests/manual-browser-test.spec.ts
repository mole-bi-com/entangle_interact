import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3002';

test('Manual Doctor Dashboard Test', async ({ page }) => {
  // Set up console message listener
  const consoleMessages: any[] = [];
  const consoleErrors: any[] = [];

  page.on('console', msg => {
    consoleMessages.push({ type: msg.type(), text: msg.text() });
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', error => {
    console.log('PAGE ERROR:', error.message);
    consoleErrors.push(`PAGE ERROR: ${error.message}`);
  });

  // Navigate to login
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('networkidle');

  console.log('=== LOGIN PAGE LOADED ===');

  // Login as doctor
  await page.fill('input[type="email"]', 'doctor@test.com');
  await page.fill('input[type="password"]', 'test1234');
  await page.click('button[type="submit"]');

  // Wait for navigation
  await page.waitForTimeout(3000);

  const currentUrl = page.url();
  console.log('Current URL after login:', currentUrl);

  // Take screenshot
  await page.screenshot({
    path: '/Users/swoosh/Desktop/code project/entangle_interactive/frontend/tests/screenshots/manual-doctor-dashboard.png',
    fullPage: true
  });

  // Log console errors
  console.log('\n=== CONSOLE MESSAGES ===');
  consoleMessages.forEach(msg => {
    console.log(`[${msg.type}]`, msg.text);
  });

  console.log('\n=== CONSOLE ERRORS ===');
  consoleErrors.forEach(err => {
    console.log('ERROR:', err);
  });

  // Check for error boundary
  const errorBoundary = await page.locator('text=Something went wrong').count();
  console.log('\nError boundary visible:', errorBoundary > 0);

  // Wait longer to see the page
  await page.waitForTimeout(5000);
});
