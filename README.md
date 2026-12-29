# Meta Ads Post ID Finder

A Chrome MV3 extension for Meta Ads Manager. Shows each ad's Facebook Post ID in the Ads table with one-click copy, for reusing existing posts when duplicating ads. Plain JS and CSS, no build step, no dependencies, no server.

## Load it
1. Unzip. Open `chrome://extensions` and turn on Developer mode.
2. Click Load unpacked and pick this folder.
3. Reload Ads Manager and open the Ads tab.

## Use it
- Post ID column: sits after Ad, stays pinned while other columns scroll under it. Click to copy. Resize the Ad column as usual.
- Look up: rechecks captured data. It never guesses. If it fails, open the ad's Preview (this may load its data) and click again. It does not click through Preview/Share for you.
- Popup: hide the column, switch between post ID and full `PAGEID_POSTID`, see live counts, copy debug info, and open the feedback form on the website.

Test: `node --test tests/core.test.js`

## Privacy
The extension keeps all ad data in your browser and sends nothing. The optional feedback link in the popup and the uninstall feedback page open forms on the website, powered by Tally; answers are only sent when you submit a form.

## Publishing (v1.0)

- **Step-by-step Chrome Web Store guide + copy-paste listing:** `store/PUBLISHING.md`
- **Upload package:** `./scripts/package.sh` → `dist/meta-ads-post-id-finder-v1.0.zip` (runtime files only)
- **Landing page:** `site/` (static, SEO meta + Open Graph + JSON-LD; clean URLs like `/privacy`, `/feedback`; Cloudflare Pages deploy notes in `site/README.md`)
- **Feedback forms:** `site/feedback.html` (linked from the popup) and `site/uninstall-feedback.html` (opened after uninstall), both embedded from Tally and redirecting to `site/thank-you.html` on submission
- **Privacy policy:** `site/privacy.html`
- **Store assets:** `store/screenshots/` (3 × 1280×800 PNG cropped/redacted from real captures), `store/promo/` (small tile + marquee), `store/icon-128.png`
- **Re-render promo tiles and OG image:** `./scripts/render-assets.sh` (from real screenshots via `store/promo/promo.html`)
- **Re-process raw screenshots (private, gitignored in `store/source/`):** `python3 scripts/process-screenshots.py`

Developers and AI agents: see `AGENTS.md`.
