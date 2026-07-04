// Finds Instagram accounts in the home-workout / calisthenics niche that:
//   - Mention "open for collabs" or similar in their bio
//   - Have 10k–100k followers
//   - Posted within the last 7 days
//
// Strategy: search Linktree pages via DDG (mid-tier creators use Linktree,
// it's fully indexed, and collab mentions appear in the page content).
// Then extract the Instagram handle from each Linktree page and verify the
// Instagram profile for follower count + last post date.
//
// Usage: node tools/find_collab_accounts.js

const { chromium } = require('@playwright/test');
const fs = require('fs');

const BRAVE_PATH = "C:/Users/Sa'adAlly/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe";

const MIN_FOLLOWERS = 10_000;
const MAX_FOLLOWERS = 100_000;
const MAX_DAYS_AGO  = 7;
const TARGET_COUNT  = 5;
const BASE_DELAY_MS = 4000;

// Broad collab signal — catches "open for collabs", "dm for collabs",
// "collab inquiries", "available for collabs", "business inquiries", etc.
const COLLAB_RE = /open.{0,12}collab|dm.{0,15}collab|collab.{0,12}open|collab.{0,15}dm|collab\s+inquir|open\s+to\s+collaborat|available.{0,10}collab|collab\s*\?/i;

const SKIP_HANDLES = new Set([
  'p', 'reel', 'explore', 'stories', 'tv', 'tags', 'accounts',
  'web', 'about', 'directory', 'legal', 'help', 'privacy', 'terms', 'developer',
]);

// DDG queries targeting Linktree pages — bio-link pages used heavily by 10k–100k creators
const SEARCH_QUERIES = [
  `site:linktr.ee "open for collabs" fitness workout`,
  `site:linktr.ee "dm for collabs" fitness`,
  `site:linktr.ee "open for collabs" calisthenics`,
  `site:linktr.ee "open to collabs" home workout`,
  `site:linktr.ee "collab" calisthenics fitness creator`,
  `site:linktr.ee "open for collabs" gym workout`,
  `site:linktr.ee "dm for collab" workout fitness`,
];

// ── Helpers ────────────────────────────────────────────────────────────────

async function navigateWithRetry(page, url, maxAttempts = 3) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      return true;
    } catch {
      // Instagram often aborts navigation but the page content is still there —
      // check if we landed on the right hostname before giving up.
      try {
        const landed = page.url();
        if (landed.includes('instagram.com') || landed.includes('linktr.ee')) return true;
      } catch { /* page context gone */ }

      if (attempt === maxAttempts - 1) return false;
      const backoff = 1500 * Math.pow(2, attempt) + Math.random() * 500;
      console.log(`  ▸ Retry in ${Math.round(backoff)}ms...`);
      await new Promise(r => setTimeout(r, backoff));
    }
  }
  return false;
}

function parseFollowers(raw) {
  if (!raw) return 0;
  const clean = raw.replace(/,/g, '').trim();
  const match = clean.match(/^([\d.]+)([km]?)$/i);
  if (!match) return 0;
  let n = parseFloat(match[1]);
  const suffix = match[2].toLowerCase();
  if (suffix === 'k') n *= 1_000;
  if (suffix === 'm') n *= 1_000_000;
  return Math.round(n);
}

// ── Phase 1a: Fetch Linktree URLs from DDG ─────────────────────────────────

async function fetchLinktreeUrls(page, query, offset = 0) {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}&kl=us-en${offset > 0 ? `&s=${offset}` : ''}`;
  const ok = await navigateWithRetry(page, url);
  if (!ok) return [];
  await new Promise(r => setTimeout(r, 1000));

  const hrefs = await page.evaluate(() =>
    [...document.querySelectorAll('a.result__a, a.result-link')]
      .map(a => a.getAttribute('href') || '')
  );

  const linktreeUrls = [];
  for (const href of hrefs) {
    const match = href.match(/[?&]uddg=([^&]+)/);
    const decoded = match ? decodeURIComponent(match[1]) : href;
    if (!decoded.includes('linktr.ee')) continue;
    try {
      const u = new URL(decoded);
      const handle = u.pathname.split('/').filter(Boolean)[0];
      if (handle && handle !== 'link') {
        linktreeUrls.push(`https://linktr.ee/${handle}`);
      }
    } catch { /* malformed */ }
  }

  return linktreeUrls;
}

// ── Phase 1b: Extract Instagram handle from a Linktree page ───────────────

async function extractInstagramHandle(page, linktreeUrl) {
  const ok = await navigateWithRetry(page, linktreeUrl);
  if (!ok) return null;
  await new Promise(r => setTimeout(r, 2000));

  return page.evaluate((skip) => {
    // Look for any link pointing to instagram.com
    for (const a of document.querySelectorAll('a[href]')) {
      try {
        const u = new URL(a.href);
        if (!u.hostname.includes('instagram.com')) continue;
        const segments = u.pathname.split('/').filter(Boolean);
        if (segments.length === 1 && !skip.includes(segments[0])) {
          return segments[0];
        }
      } catch { /* malformed */ }
    }

    // Fallback: scan raw text for instagram.com/handle patterns
    const text = document.body.innerText || '';
    const m = text.match(/instagram\.com\/([a-zA-Z0-9._]{3,30})/);
    return m && !skip.includes(m[1]) ? m[1] : null;
  }, [...SKIP_HANDLES]);
}

// ── Phase 2: Visit Instagram profile and extract signals ───────────────────

async function scrapeInstagramProfile(page, handle) {
  const profileUrl = `https://www.instagram.com/${handle}/`;
  const ok = await navigateWithRetry(page, profileUrl);
  if (!ok) return null;

  // Wait for render — posts grid may briefly load before login modal
  await new Promise(r => setTimeout(r, 3000));

  return page.evaluate(() => {
    const ogDesc   = document.querySelector('meta[property="og:description"]')?.content || '';
    const metaDesc = document.querySelector('meta[name="description"]')?.content       || '';
    const description = ogDesc || metaDesc;

    // "10.5K Followers, 300 Following, 1,234 Posts - ..."
    const followerRaw = description.match(/([\d,]+(?:\.\d+)?[km]?)\s+Followers/i)?.[1] || '';

    // Post timestamps from the grid
    const datetimes = [...document.querySelectorAll('time[datetime]')]
      .map(t => t.getAttribute('datetime'))
      .filter(Boolean);

    // JSON-LD fallback
    let ldFollowers = '';
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const data = JSON.parse(script.textContent);
        const stats = Array.isArray(data.interactionStatistic)
          ? data.interactionStatistic
          : [data.interactionStatistic].filter(Boolean);
        const follow = stats.find(s => s?.interactionType?.includes('Follow'));
        if (follow?.userInteractionCount) ldFollowers = String(follow.userInteractionCount);
      } catch { /* not JSON */ }
    }

    return { description, followerRaw, ldFollowers, datetimes };
  });
}

// ── Main ───────────────────────────────────────────────────────────────────

async function main() {
  fs.mkdirSync('.tmp', { recursive: true });

  const browser = await chromium.launch({
    executablePath: BRAVE_PATH,
    headless: false,
    args: ['--no-sandbox'],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });

  const page = await context.newPage();

  console.log('\nNiche: home workout / calisthenics');
  console.log('Source: Linktree pages (mid-tier creator sweet spot)');
  console.log(`Criteria: ${(MIN_FOLLOWERS/1000).toFixed(0)}k–${(MAX_FOLLOWERS/1000).toFixed(0)}k followers · collab bio · posted ≤${MAX_DAYS_AGO} days ago\n`);

  // ── PHASE 1: Collect Linktree pages → Instagram handles ──────────────────
  const seenLinktrees = new Set();
  const seenHandles   = new Set();
  const candidates    = []; // { handle, linktreeUrl }

  for (const query of SEARCH_QUERIES) {
    if (candidates.length >= 60) break;
    console.log(`Searching DDG: ${query}`);

    for (const offset of [0, 10, 20]) {
      const ltUrls = await fetchLinktreeUrls(page, query, offset);
      const fresh  = ltUrls.filter(u => !seenLinktrees.has(u));
      fresh.forEach(u => seenLinktrees.add(u));

      console.log(`  ▸ offset ${offset}: ${ltUrls.length} Linktree URLs, ${fresh.length} new`);

      for (const ltUrl of fresh) {
        if (candidates.length >= 60) break;
        await new Promise(r => setTimeout(r, 800 + Math.random() * 400));

        const handle = await extractInstagramHandle(page, ltUrl);
        if (!handle || seenHandles.has(handle)) continue;
        seenHandles.add(handle);
        candidates.push({ handle, linktreeUrl: ltUrl });
        console.log(`    → @${handle}  (from ${ltUrl})`);
      }

      await new Promise(r => setTimeout(r, 1500 + Math.random() * 800));
      if (ltUrls.length === 0) break;
    }
  }

  console.log(`\nTotal candidates: ${candidates.length}. Pausing 15s before hitting Instagram...\n`);
  await new Promise(r => setTimeout(r, 15000));

  // ── PHASE 2: Verify each Instagram profile ───────────────────────────────
  const results = [];
  const today   = new Date();
  let   checked = 0;

  for (const { handle, linktreeUrl } of candidates) {
    if (results.length >= TARGET_COUNT) break;
    checked++;
    console.log(`── [${checked}] @${handle}  (${results.length}/${TARGET_COUNT} confirmed)`);

    const data = await scrapeInstagramProfile(page, handle);
    if (!data) { console.log('  ✗ Could not load profile'); continue; }

    const { description, followerRaw, ldFollowers, datetimes } = data;

    // Follower count
    const followers = parseFollowers(followerRaw || ldFollowers);
    if (followers === 0) {
      console.log('  ✗ Follower count unreadable (requires login)');
      continue;
    }
    if (followers < MIN_FOLLOWERS || followers > MAX_FOLLOWERS) {
      console.log(`  ✗ ${followers.toLocaleString()} followers — outside ${(MIN_FOLLOWERS/1000).toFixed(0)}k–${(MAX_FOLLOWERS/1000).toFixed(0)}k`);
      continue;
    }

    // Collab mention in bio
    if (!COLLAB_RE.test(description)) {
      console.log('  ✗ No collab mention in Instagram bio');
      continue;
    }

    // Last post date
    let lastPostStr    = 'unknown — verify manually';
    let passDateCheck  = true; // include if we can't determine date

    if (datetimes.length > 0) {
      const dates = datetimes
        .map(d => new Date(d))
        .filter(d => !isNaN(d.getTime()))
        .sort((a, b) => b - a);

      if (dates.length > 0) {
        const daysDiff = (today - dates[0]) / (1000 * 60 * 60 * 24);
        if (daysDiff > MAX_DAYS_AGO) {
          console.log(`  ✗ Last post ${Math.round(daysDiff)} days ago`);
          passDateCheck = false;
        } else {
          lastPostStr = dates[0].toDateString();
        }
      }
    }

    if (!passDateCheck) continue;

    console.log(`  ✓ ${followers.toLocaleString()} followers · last post: ${lastPostStr}`);
    results.push({ handle, url: `https://www.instagram.com/${handle}/`, linktreeUrl, followers, lastPost: lastPostStr, bio: description.slice(0, 250) });

    await new Promise(r => setTimeout(r, BASE_DELAY_MS + Math.random() * 1000));
  }

  await browser.close();

  // ── Output ────────────────────────────────────────────────────────────────
  fs.writeFileSync('.tmp/collab_accounts.json', JSON.stringify(results, null, 2));

  console.log('\n' + '═'.repeat(62));
  console.log('  INSTAGRAM COLLAB ACCOUNTS — HOME WORKOUT / CALISTHENICS');
  console.log('═'.repeat(62));

  results.forEach((r, i) => {
    console.log(`\n${i + 1}. @${r.handle}`);
    console.log(`   Followers : ${r.followers.toLocaleString()}`);
    console.log(`   Last post : ${r.lastPost}`);
    console.log(`   Profile   : ${r.url}`);
    console.log(`   Linktree  : ${r.linktreeUrl}`);
    console.log(`   Bio       : ${r.bio.slice(0, 120)}`);
  });

  console.log('\n' + '─'.repeat(62));
  console.log(`  Profiles checked : ${checked}`);
  console.log(`  Matches found    : ${results.length}/${TARGET_COUNT}`);
  console.log('─'.repeat(62) + '\n');
}

main().catch(err => { console.error('\nFatal:', err.message); process.exit(1); });
