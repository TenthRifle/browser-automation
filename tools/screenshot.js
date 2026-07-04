// Usage: node tools/screenshot.js <url> [filename.png] [--full] [--mobile]
const { chromium, devices } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const BRAVE_PATH = "C:/Users/Sa'adAlly/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe";

async function main() {
  const args = process.argv.slice(2);

  if (!args[0]) {
    console.error('Usage: node tools/screenshot.js <url> [filename.png] [--full] [--mobile]');
    process.exit(1);
  }

  const url = args[0];
  const outFile = args.find(a => a.endsWith('.png')) || 'screenshot.png';
  const fullPage = args.includes('--full');
  const mobile = args.includes('--mobile');

  const outputDir = '.tmp/screenshots';
  fs.mkdirSync(outputDir, { recursive: true });

  const browser = await chromium.launch({ executablePath: BRAVE_PATH, headless: true });
  const context = await browser.newContext(
    mobile
      ? { ...devices['iPhone 14'], deviceScaleFactor: 3 }
      : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }
  );

  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });

  if (fullPage) {
    // Scroll to trigger lazy-load and scroll-reveal animations
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
  }

  const outputPath = path.join(outputDir, outFile);
  await page.screenshot({ path: outputPath, fullPage });
  await browser.close();

  console.log(`Screenshot saved: ${outputPath}`);
}

main().catch(err => { console.error(err); process.exit(1); });
