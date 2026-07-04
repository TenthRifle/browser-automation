// Search DuckDuckGo for plumbers in Cape Town, visit sites until 5 with phone numbers are found.
// Uses DuckDuckGo's HTML-only endpoint — no CAPTCHA, no bot detection.
// Usage: node tools/find_plumbers.js
const { chromium } = require('@playwright/test');
const fs = require('fs');

const BRAVE_PATH = "C:/Users/Sa'adAlly/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe";
const SEARCH_QUERY = 'plumber Cape Town South Africa';
const TARGET_WITH_PHONE = 5;  // keep going until 5 sites with phone numbers are found
const MAX_SITES_TO_TRY = 30;  // hard cap to avoid infinite loops
const BASE_DELAY_MS = 2000;

const SKIP = /duckduckgo|reddit|youtube|facebook|twitter|linkedin|plumbersforums|tripadvisor|yelp/i;

// Exponential backoff with jitter for retries
async function navigateWithRetry(page, url, maxAttempts = 3) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      return true;
    } catch (err) {
      if (attempt === maxAttempts - 1) return false;
      const backoff = 1000 * Math.pow(2, attempt) + Math.random() * 500;
      console.log(`  ▸ Navigation failed — retrying in ${Math.round(backoff)}ms...`);
      await new Promise(r => setTimeout(r, backoff));
    }
  }
  return false;
}

// Fetch a batch of organic URLs from one DDG results page
// offset: DDG uses &s=N to paginate (0 = page 1, 10 = page 2, etc.)
async function fetchSearchUrls(page, query, offset, seen) {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}&kl=za-en${offset > 0 ? `&s=${offset}` : ''}`;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('#links, .result', { timeout: 15000 });

  const urls = await page.evaluate(() => {
    const found = [];
    const SKIP_RE = /duckduckgo|reddit|youtube|facebook|twitter|linkedin|plumbersforums|tripadvisor|yelp/i;

    for (const a of document.querySelectorAll('a.result__a, a.result-link')) {
      let url = null;

      // Decode actual destination from DDG's redirect parameter
      const href = a.getAttribute('href') || '';
      const match = href.match(/[?&]uddg=([^&]+)/);
      if (match) {
        try { url = decodeURIComponent(match[1]); } catch { /* ignore */ }
      }

      // Fallback: visible URL text in the result card
      if (!url) {
        const parent = a.closest('.result, .web-result');
        const urlEl = parent?.querySelector('a.result__url, .result__url');
        if (urlEl) {
          const text = urlEl.textContent.trim().replace(/^https?:\/\//, '');
          if (text) url = 'https://' + text.split('/')[0];
        }
      }

      if (!url || SKIP_RE.test(url)) continue;

      try {
        new URL(url); // validate
        found.push(url);
      } catch { /* malformed */ }
    }
    return found;
  });

  // De-duplicate against already-seen hostnames
  const fresh = [];
  for (const u of urls) {
    try {
      const host = new URL(u).hostname;
      if (!seen.has(host)) {
        seen.add(host);
        fresh.push(u);
      }
    } catch { /* skip */ }
  }
  return fresh;
}

async function extractContacts(page) {
  return page.evaluate(() => {
    const text = document.body.innerText || '';

    const phoneRegex = /(\+27|0)[\s\-.]?(\d{2,3})[\s\-.]?\d{3}[\s\-.]?\d{4}/g;
    const emailRegex = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;

    const phones = [...new Set([...text.matchAll(phoneRegex)].map(m => m[0].trim()))];
    const emails = [...new Set(
      [...text.matchAll(emailRegex)]
        .map(m => m[0].toLowerCase())
        .filter(e => !e.endsWith('.png') && !e.endsWith('.jpg') && !e.endsWith('.css') && !e.includes('example.com'))
    )];

    const ogSite  = document.querySelector('meta[property="og:site_name"]')?.content?.trim();
    const ogTitle = document.querySelector('meta[property="og:title"]')?.content?.trim();
    const raw = ogSite || ogTitle || document.title?.trim() || document.querySelector('h1')?.textContent?.trim() || '';
    const name = raw.split(/[|–—]|-(?= )/)[0].trim();

    return { name, phones, emails };
  });
}

async function findContactUrl(page, baseUrl) {
  return page.evaluate((base) => {
    const match = [...document.querySelectorAll('a[href]')].find(a =>
      /\bcontact\b/i.test(a.textContent) || /\/contact/i.test(a.href)
    );
    if (!match) return null;
    try {
      const linkHost = new URL(match.href).hostname;
      const baseHost = new URL(base).hostname;
      return linkHost === baseHost ? match.href : null;
    } catch { return null; }
  }, baseUrl);
}

async function main() {
  fs.mkdirSync('.tmp', { recursive: true });

  const browser = await chromium.launch({
    executablePath: BRAVE_PATH,
    headless: true,
    args: ['--no-sandbox'],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });

  const page = await context.newPage();

  const seenHosts    = new Set();  // tracks URLs already queued (across DDG pages)
  let   urlQueue     = [];         // pool of URLs yet to visit
  let   ddgOffset    = 0;          // DDG pagination offset
  let   sitesVisited = 0;
  const withPhone    = [];         // results that have a phone number
  const allResults   = [];

  try {
    // ── SEED: fetch first DDG results page ────────────────────────────────
    console.log(`\n🔍  Searching DuckDuckGo: "${SEARCH_QUERY}"...`);
    urlQueue = await fetchSearchUrls(page, SEARCH_QUERY, ddgOffset, seenHosts);
    ddgOffset += 10;
    console.log(`  ▸ ${urlQueue.length} URLs queued from page 1\n`);

    // ── VISIT LOOP ────────────────────────────────────────────────────────
    while (withPhone.length < TARGET_WITH_PHONE && sitesVisited < MAX_SITES_TO_TRY) {

      // Refill queue from the next DDG page when we run low
      if (urlQueue.length === 0) {
        console.log(`\n  ▸ Fetching more results (DDG offset ${ddgOffset})...`);
        const more = await fetchSearchUrls(page, SEARCH_QUERY, ddgOffset, seenHosts);
        ddgOffset += 10;
        if (more.length === 0) {
          console.log('  ▸ No more results available — stopping.');
          break;
        }
        urlQueue.push(...more);
        console.log(`  ▸ ${more.length} new URLs queued\n`);
      }

      const url = urlQueue.shift();
      sitesVisited++;
      console.log(`── [${sitesVisited}] ${url}  (${withPhone.length}/${TARGET_WITH_PHONE} phones found so far)`);

      let contacts = { name: '', phones: [], emails: [] };
      const loaded = await navigateWithRetry(page, url);

      if (!loaded) {
        console.warn('  ✗ Could not load — skipping');
      } else {
        await page.waitForTimeout(1500);
        contacts = await extractContacts(page);

        if (contacts.phones.length === 0 && contacts.emails.length === 0) {
          const contactUrl = await findContactUrl(page, url);
          if (contactUrl && contactUrl !== page.url()) {
            const ok = await navigateWithRetry(page, contactUrl);
            if (ok) {
              await page.waitForTimeout(1000);
              const sub = await extractContacts(page);
              contacts.phones = sub.phones;
              contacts.emails = sub.emails;
              if (!contacts.name) contacts.name = sub.name;
              console.log(`  ▸ Checked contact page: ${contactUrl}`);
            }
          }
        }
      }

      const hasPhone = contacts.phones.length > 0;
      console.log(`  ▸ Name  : ${contacts.name || '(unknown)'}`);
      console.log(`  ▸ Phones: ${hasPhone ? contacts.phones.join(', ') : 'none — skipping'}`);
      if (contacts.emails.length > 0) console.log(`  ▸ Emails: ${contacts.emails.join(', ')}`);

      const entry = { rank: sitesVisited, url, name: contacts.name, phones: contacts.phones, emails: contacts.emails };
      allResults.push(entry);
      if (hasPhone) withPhone.push(entry);

      // Rate-limited pause between visits
      const waitMs = BASE_DELAY_MS + Math.random() * 1000;
      console.log(`  ▸ Pausing ${Math.round(waitMs / 1000)}s...\n`);
      await new Promise(r => setTimeout(r, waitMs));
    }
  } finally {
    await browser.close();
  }

  // ── SUMMARY REPORT ─────────────────────────────────────────────────────
  const totalContacts = withPhone.reduce((s, r) => s + r.phones.length + r.emails.length, 0);

  console.log('\n' + '═'.repeat(55));
  console.log('  PLUMBER CONTACTS — CAPE TOWN');
  console.log('═'.repeat(55));

  withPhone.forEach((r, i) => {
    console.log(`\n${i + 1}. ${r.name || '(unknown)'}`);
    console.log(`   URL    : ${r.url}`);
    console.log(`   Phones : ${r.phones.join(', ')}`);
    console.log(`   Emails : ${r.emails.length > 0 ? r.emails.join(', ') : '—'}`);
  });

  console.log('\n' + '─'.repeat(55));
  console.log(`  Sites tried   : ${sitesVisited}`);
  console.log(`  With phone    : ${withPhone.length}`);
  console.log(`  With email    : ${withPhone.filter(r => r.emails.length > 0).length}`);
  console.log(`  Total contacts: ${totalContacts}`);
  console.log('─'.repeat(55));

  if (withPhone.length < TARGET_WITH_PHONE) {
    console.log(`\n⚠️  Only found ${withPhone.length}/${TARGET_WITH_PHONE} sites with phones after trying ${sitesVisited} sites.`);
  }

  const outPath = '.tmp/plumbers_cape_town.json';
  fs.writeFileSync(outPath, JSON.stringify(withPhone, null, 2));
  console.log(`\nResults saved: ${outPath}\n`);
}

main().catch(err => { console.error('\nFatal:', err.message); process.exit(1); });
