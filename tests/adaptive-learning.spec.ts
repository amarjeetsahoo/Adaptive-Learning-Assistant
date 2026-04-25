import { test, expect } from '@playwright/test';

test.describe('Adaptive Learning Assistant E2E', () => {

  test.beforeEach(async ({ page }) => {
    // Clear localStorage before each test so we get a fresh onboarding
    await page.goto('http://localhost:3000');
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();
  });

  test('should complete onboarding flow and navigate to chat', async ({ page }) => {
    // Verify we are on the landing page
    await expect(page.locator('h1')).toContainText('Welcome to Adaptive Learn');
    
    // Start onboarding
    await page.click('text=Start Onboarding');
    
    // Question 1: Name
    await expect(page.locator('text=What should I call you?')).toBeVisible();
    await page.fill('input[type="text"]', 'Test User');
    await page.click('button[type="submit"]');

    // Question 2: Goals
    await expect(page.locator('text=What are you trying to learn?')).toBeVisible();
    await page.fill('input[type="text"]', 'Playwright Testing');
    await page.click('button[type="submit"]');

    // Question 3: Background
    await expect(page.locator('text=background or experience level')).toBeVisible();
    await page.fill('input[type="text"]', 'Beginner');
    await page.click('button[type="submit"]');

    // Question 4: Style (Button choice)
    await expect(page.locator('text=How do you prefer to learn?')).toBeVisible();
    await page.click('text=Show me examples');

    // Question 5: Pace (Button choice)
    await expect(page.locator('text=how fast do you want to move?')).toBeVisible();
    await page.click('text=Balanced');

    // Verify redirect to chat
    await expect(page).toHaveURL(/.*chat/);
    await expect(page.locator('text=Playwright Testing')).toBeVisible(); // Check sidebar goal
    
    // Verify Assistant's first message appears
    await expect(page.locator('text=Welcome back, Test User')).toBeVisible();
  });

  test('chat interaction should update mode and concept mastery', async ({ page }) => {
    // Fast-track onboarding via localStorage injection
    await page.evaluate(() => {
      window.localStorage.setItem('adaptive-learning-storage', JSON.stringify({
        state: {
          profile: {
            id: '123', name: 'Tester', goals: 'E2E', background: 'None',
            learningStyle: 'visual', pace: 'quick', onboardingComplete: true, sessionsCompleted: 0
          },
          messages: [],
          knowledgeGraph: {}
        },
        version: 0
      }));
    });
    await page.goto('http://localhost:3000/chat');

    // Wait for the greeting
    await expect(page.locator('text=Welcome back, Tester')).toBeVisible();

    // 1. Send normal message -> Teach Mode
    await page.fill('input[type="text"]', 'Hello, let us start.');
    await page.click('button:has-text("Send")');

    // Wait for mock AI (takes ~1.5s)
    await expect(page.locator('text=Based on your goal')).toBeVisible({ timeout: 5000 });
    
    // Verify knowledge graph updated (basics concept should appear)
    await expect(page.locator('text=basics')).toBeVisible();

    // 2. Send "I don't understand" -> triggers Re-explain Mode
    await page.fill('input[type="text"]', 'I don\'t understand this at all.');
    await page.click('button:has-text("Send")');
    await expect(page.locator('text=Let me try a different approach')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=Current Mode: reexplain')).toBeVisible();

    // 3. Send "ready" -> triggers Quiz Mode
    await page.fill('input[type="text"]', 'I am ready for the next part.');
    await page.click('button:has-text("Send")');
    await expect(page.locator('text=Let\'s test your understanding')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=Current Mode: quiz')).toBeVisible();

    // 4. Send a long answer in quiz mode -> triggers Reward and Teach Mode
    await page.fill('input[type="text"]', 'This is a very long and detailed answer to demonstrate that I have understood the concept thoroughly.');
    await page.click('button:has-text("Send")');
    await expect(page.locator('text=Spot on!')).toBeVisible({ timeout: 5000 });
    
    // Verify new concept unlocked
    await expect(page.locator('text=advanced-config')).toBeVisible();
  });
});
