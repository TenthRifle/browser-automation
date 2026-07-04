// Headed walkthrough of the onboarding form — fills every field and reports bugs.
// Usage: node tools/test_form.js
const { chromium } = require('@playwright/test');

const BRAVE_PATH = "C:/Users/Sa'adAlly/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe";
const BASE_URL = 'http://localhost:3001';
const SLOW_MO = 350; // ms between actions — comfortable to watch

const bugs = [];
const log = (msg) => console.log(`  ▸ ${msg}`);
const bug = (msg) => { bugs.push(msg); console.warn(`  ✗ BUG: ${msg}`); };

async function type(page, text) {
  await page.keyboard.type(text, { delay: 70 });
}

async function pressEnter(page) {
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
}

async function clickChoice(page, label) {
  const btn = page.locator(`button`).filter({ hasText: label }).first();
  await btn.waitFor({ state: 'visible', timeout: 5000 });
  await btn.click();
  await page.waitForTimeout(800);
}

async function main() {
  const browser = await chromium.launch({
    executablePath: BRAVE_PATH,
    headless: false,
    slowMo: SLOW_MO,
    args: ['--no-sandbox', '--start-maximized'],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  const page = await context.newPage();

  // ── OPEN ──────────────────────────────────────────────────────────────
  console.log('\n🌐  Opening form...');
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);

  // Verify Q1 loaded
  const q1 = await page.locator('h1').first().textContent();
  log(`Page loaded — heading: "${q1?.trim()}"`);
  if (!q1?.includes('first name')) bug('Q1 heading missing expected text');

  // ── Q1: FIRST NAME ────────────────────────────────────────────────────
  console.log('\n📝  Q1 — First name');
  await type(page, "Sa'ad");
  await pressEnter(page);

  // ── Q2: LAST NAME + interpolation check ───────────────────────────────
  console.log('\n📝  Q2 — Last name');
  const q2text = await page.locator('h1').first().textContent();
  log(`Heading: "${q2text?.trim()}"`);
  if (!q2text?.includes("Sa'ad")) bug('{firstName} interpolation not working in Q2 label');
  await type(page, 'Ally');
  await pressEnter(page);

  // ── Q3: PHONE ─────────────────────────────────────────────────────────
  console.log('\n📝  Q3 — Phone');
  await type(page, '+1 (647) 555-0192');
  await pressEnter(page);

  // ── Q4: BUSINESS ──────────────────────────────────────────────────────
  console.log('\n📝  Q4 — Business');
  await type(page, 'Tenth Media');
  await pressEnter(page);

  // ── Q5: ROLE (choice) ─────────────────────────────────────────────────
  console.log('\n🔘  Q5 — Role');
  await clickChoice(page, 'Founder');

  // ── Q6: REFERRAL (choice) ─────────────────────────────────────────────
  console.log('\n🔘  Q6 — Referral');
  await clickChoice(page, 'Referral');

  // ── Q7: GOAL ──────────────────────────────────────────────────────────
  console.log('\n📝  Q7 — Goal');
  await type(page, 'Scale client acquisition with smarter digital tools');
  await pressEnter(page);

  // ── Q8: COMPANY SIZE (choice) ─────────────────────────────────────────
  console.log('\n🔘  Q8 — Team size');
  await clickChoice(page, '2');

  // ── Q9: BUDGET (choice) ───────────────────────────────────────────────
  console.log('\n🔘  Q9 — Budget');
  await clickChoice(page, '$1,000');

  // ── Q10: CHALLENGE ────────────────────────────────────────────────────
  console.log('\n📝  Q10 — Challenge');
  await type(page, 'Converting inbound leads consistently — the pipeline stalls after first contact');
  await pressEnter(page);

  // ── Q11: SUCCESS ──────────────────────────────────────────────────────
  console.log('\n📝  Q11 — Success');
  await type(page, '3 new enterprise clients signed and a repeatable sales process in place');
  await pressEnter(page);

  // ── Q12: EXTRA (optional — test skip) ────────────────────────────────
  console.log('\n📝  Q12 — Extra (skipping optional)');
  await pressEnter(page);

  // ── SUMMARY SCREEN ────────────────────────────────────────────────────
  console.log('\n📋  Summary screen');
  await page.waitForTimeout(800);
  const summaryH1 = await page.locator('h1').first().textContent();
  log(`Heading: "${summaryH1?.trim()}"`);
  if (!summaryH1?.toLowerCase().includes("here's what")) {
    bug('Summary screen did not appear after last question');
  }

  // Count answer rows — each row is a <button> inside the answers container
  // Use data from the border-b structure: buttons inside the rounded-2xl container
  const rows = await page.locator('div.rounded-2xl button').count();
  log(`Answer rows visible: ${rows}`);
  if (rows < 11) bug(`Expected ≥11 answer rows on summary, got ${rows}`);

  await page.waitForTimeout(1500);

  // Test back-to-edit: click first row
  console.log('\n✏️   Testing edit — clicking Q1 row to go back');
  await page.locator('[class*="group"]').first().click();
  await page.waitForTimeout(800);
  const backH1 = await page.locator('h1').first().textContent();
  log(`After edit click: "${backH1?.trim()}"`);
  if (!backH1?.includes('first name')) bug('Edit button did not navigate back to Q1');

  // Re-advance through Q1 back to summary
  log('Re-submitting Q1 to return to summary');
  await pressEnter(page); // Q1 still has value, should advance
  await page.waitForTimeout(600);

  // Should be on Q2 now — advance all the way back to summary via Enter
  for (let i = 2; i <= 12; i++) {
    await pressEnter(page);
    await page.waitForTimeout(500);
  }

  // ── SUBMIT ────────────────────────────────────────────────────────────
  console.log('\n🚀  Submitting');
  await page.waitForTimeout(800);
  const submitBtn = page.locator('button', { hasText: 'Submit' });
  await submitBtn.waitFor({ state: 'visible', timeout: 5000 });
  await submitBtn.click();
  await page.waitForTimeout(1500);

  // ── THANK YOU ─────────────────────────────────────────────────────────
  console.log('\n🎉  Thank You screen');
  const tyH1 = await page.locator('h1').first().textContent();
  log(`Heading: "${tyH1?.trim()}"`);
  if (!tyH1?.includes("Sa'ad")) bug("Thank You screen does not show the user's first name");
  if (!tyH1?.toLowerCase().includes("all set")) bug("Thank You screen missing 'all set' copy");

  await page.waitForTimeout(4000);

  // ── REPORT ────────────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(50));
  if (bugs.length === 0) {
    console.log('✅  No bugs found — form works end to end.');
  } else {
    console.log(`❌  ${bugs.length} bug(s) found:`);
    bugs.forEach((b, i) => console.log(`  ${i + 1}. ${b}`));
  }
  console.log('─'.repeat(50) + '\n');

  await browser.close();
}

main().catch(err => { console.error('\nFatal:', err.message); process.exit(1); });
