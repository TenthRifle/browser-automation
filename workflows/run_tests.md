# Workflow: Run Playwright Tests

## Objective
Write and run automated browser tests against web apps using Playwright CLI with Brave.

## Prerequisites
- Node.js installed
- `@playwright/test` installed (`npm install` from project root)
- Brave browser at: `C:/Users/Sa'adAlly/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe`

## Running Tests

```bash
# Run all tests headlessly
npx playwright test

# Run with visible browser (useful for debugging)
npx playwright test --headed

# Run a specific test file
npx playwright test tests/example.spec.ts

# Run in interactive UI mode (best for building/debugging)
npx playwright test --ui

# Open the last HTML test report
npx playwright show-report
```

## Writing Tests

Test files go in `tests/` and must end in `.spec.ts`.

```typescript
import { test, expect } from '@playwright/test';

test('page has correct title', async ({ page }) => {
  await page.goto('https://myapp.com');
  await expect(page).toHaveTitle(/My App/);
});

test('button click works', async ({ page }) => {
  await page.goto('https://myapp.com');
  await page.click('text=Submit');
  await expect(page.locator('.success-message')).toBeVisible();
});
```

## Generating Tests with Codegen

Playwright can record your browser actions and generate test code automatically:

```bash
npx playwright codegen https://myapp.com
```

This opens Brave with a recorder panel. Click through your app and Playwright writes the test code for you. Copy it into a new file in `tests/`.

## Configuration
`playwright.config.ts` at the project root controls:
- Browser: Brave (via `executablePath`)
- Test directory: `./tests`
- Output: `.tmp/test-results`
- Screenshots: captured only on failure

## Edge Cases
- **Tests fail intermittently**: Add `await page.waitForSelector(...)` before assertions on dynamically loaded content.
- **Localhost not reachable**: Ensure your dev server is running before running tests.
- **Slow CI environment**: Increase `timeout` in `playwright.config.ts` under `use: { actionTimeout: 10000 }`.
