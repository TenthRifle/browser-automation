# Workflow: Take a Screenshot

## Objective
Capture a screenshot of any URL using Playwright and Brave browser.

## Required Inputs
- `url` — the page to screenshot
- `filename` — output filename (optional, defaults to `screenshot.png`)

## Tool
`tools/screenshot.js`

## Usage

```bash
# Viewport screenshot (1440×900 @2x — default)
node tools/screenshot.js <url> [filename.png]

# Full-page screenshot (scrolls to trigger lazy-load and animations)
node tools/screenshot.js <url> [filename.png] --full

# Mobile screenshot (iPhone 14 emulation)
node tools/screenshot.js <url> [filename.png] --mobile
```

## Examples

```bash
node tools/screenshot.js https://example.com example.png
node tools/screenshot.js http://localhost:3000 app-full.png --full
node tools/screenshot.js https://google.com google-mobile.png --mobile
```

## Output
Screenshots are saved to `.tmp/screenshots/<filename>`. This directory is created automatically if it doesn't exist.

## Edge Cases
- **Page loads slowly**: The tool waits for `networkidle` (no network requests for 500ms). For very slow pages, this may timeout after 30 seconds.
- **Animations not visible**: Use `--full` flag — it scrolls the page to trigger scroll-reveal effects before capturing.
- **Login-required pages**: Use a test user or pre-authenticated session; this tool does not handle auth flows.
