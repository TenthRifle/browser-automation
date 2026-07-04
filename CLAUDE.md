# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Browser Requirement

All automation runs through **Brave** (not Chrome). The path is hardcoded in every script and in `playwright.config.ts`:

```
C:/Users/Sa'adAlly/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe
```

Do **not** attempt to install or use a Playwright-managed Chrome binary (`npx playwright install chrome` is blocked on this machine).

## Two Execution Patterns

### 1. Playwright test runner — for `tests/*.spec.ts`

```bash
npm test                                  # headless
npm run test:headed                       # visible browser
npx playwright test tests/example.spec.ts # single file
npm run test:ui                           # interactive UI mode
npm run report                            # view last HTML report
npm run codegen                           # record actions → generate test code
```

Test output goes to `.tmp/test-results/`. Screenshots are saved only on failure.

### 2. Standalone node scripts — for `tools/*.js`

These are not test files. Run them directly:

```bash
node tools/screenshot.js <url> [filename.png] [--full] [--mobile]
node tools/test_form.js
node tools/find_plumbers.js
```

Tools manage their own browser lifecycle (launch → do work → close). They write output to `.tmp/`.

## Tool Conventions

When writing a new tool in `tools/`:

- Import from `@playwright/test` (already installed), not from `playwright`
- Always use the `BRAVE_PATH` constant for `executablePath`
- Use `headless: false` for scripts that interact with real sites (avoids bot detection); `headless: true` is fine for local/controlled pages
- Wrap the main logic in `async function main()` and call `main().catch(err => { console.error(err); process.exit(1); })`
- Always `await browser.close()` in a `finally` block
- Temporary output (screenshots, JSON exports) goes under `.tmp/`

## Search Scraping

Google and Bing both CAPTCHA-block this network's IP. Use **DuckDuckGo's HTML-only endpoint** instead — no bot detection, no JavaScript required:

```
https://html.duckduckgo.com/html/?q=QUERY&kl=za-en
```

DDG HTML wraps outbound links via `//duckduckgo.com/l/?uddg=ENCODED_URL`. Decode the actual destination with:

```js
const match = href.match(/[?&]uddg=([^&]+)/);
const url = decodeURIComponent(match[1]);
```

Paginate with `&s=10`, `&s=20`, etc.

## Apps

`apps/onboarding-form/` is a Next.js 16 + React 19 + Tailwind CSS 4 app. Run it separately on `localhost:3001` before using `tools/test_form.js` against it.

```bash
cd apps/onboarding-form && npm run dev
```
