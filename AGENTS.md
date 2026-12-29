# AGENTS.md: guide for AI coding agents

## Product
Meta Ads Post ID Finder: a Chrome MV3 extension for Meta Ads Manager. Shows each ad's Facebook Post ID in the Ads table with one-click copy, for reusing existing posts when duplicating ads. Plain JS and CSS, no build step, no dependencies, no server.

## Files
- `manifest.json`: two content scripts (MAIN and isolated world), background service worker, popup, permissions `clipboardWrite` and `storage`.
- `background.js`: sets the uninstall feedback page URL.
- `core.js`: pure parsing, store, validation, formatting. Loaded by both worlds and by tests.
- `inject.js`: MAIN world, `document_start`. Reads clones of fetch/XHR responses.
- `content.js`: column UI, copy, popup stats.
- `styles.css`: column. `popup.html`, `popup.js`: settings, diagnostics, feedback link.
- `tests/core.test.js`: `node --test tests/core.test.js`.
- `site/`: landing page, privacy policy, Tally feedback form pages (`feedback.html`, `uninstall-feedback.html`), shared `forms.js` redirect, and `thank-you.html`.

## Data flow
network / embedded JSON → `core.extract` → records `{adId, creativeId, effectiveObjectStoryId, objectStoryId}` → `postMessage` (`postid-inject`) → store in content.js → column. content.js sends `postid-ready` to replay records it missed. Story ID is `PAGEID_POSTID`; effective wins over object.

## Never break these
1. Never guess. No queue, index or name matching. Unknown or conflicting shows "Look up". A wrong ID is worse than none.
2. Read the ad ID from the row at click time; React recycles rows.
3. Rendering must be idempotent (MutationObserver loop).
4. Column events must not reach Meta's row handlers.
5. Never alter page requests or responses. Never send data anywhere.
6. No innerHTML with captured data (only the constant icons).

## Meta DOM contract (seen December 2026; may change)
- Ad name header: `data-surface="/am/table/table_cell:forObjectType(name,ADGROUP)"`, inside `[role="row"]` inside `[role="table"]`.
- Rows: ancestor `data-surface="/am/table/table_row:<AD_ID>unit"`.
- Scrolling strips: divs with inline `transform: translate(-Xpx, ...)` and the same inline `width` as the header's scrolling strip. The header strip's parent width is the viewport.

## Layout
Post ID is a pinned, opaque overlay at the left edge of every scrolling viewport, fixed width (210px, 340px full), not resizable. It is a sibling of the transformed scrolling strip inside the strip's non-transformed parent (made `position: relative` only if static), so it never moves with the strip's transform. Meta's cells are pushed by `--postid-shift = width * (1 - x / maxScroll)` (rounded to whole px), so the last column stays reachable; the opaque pinned column hides cells Meta culls at the left edge. Never put it in the frozen Ad column or style that column: Meta's resizer must work normally. Header and footer are plain white. `paint` copies opaque background and borders from the neighbouring Meta cell (stripes, hover, header line); never hardcode row colours.

## Making changes
- No IDs: popup "Captured in total" zero means response keys changed (`adIdOf` in core.js). No column: surfaces or strip structure changed (`sync` in content.js).
- Feedback/uninstall pages: origin `https://meta-ads-post-id-finder.piyushkumar.me` is set in `background.js`, `popup.html`, and `site/`; Chrome Web Store item ID `cnedheioghllbknkbcpdlmcmionifnci` is set in `site/`. Tally form submit -> `forms.js` -> `/thank-you`. Public URLs are extensionless (`/privacy`, `/feedback`, `/uninstall-feedback`, `/thank-you`); keep `.html` files and `site/_redirects` together for Cloudflare Pages.
- Type: 14px, header bold. Add a test for parser changes; bump the version.

## Manual check
One ID per ad; header aligned; Ad column resizes and stays sticky; Post ID scrolls with metrics; last column reachable; no blank gaps mid-scroll; copy feedback; popup toggles.

## Known limits
Meta virtualizes row cells horizontally, so a cell may blank briefly near the left edge mid-scroll. "Look up" does not automate Preview.
