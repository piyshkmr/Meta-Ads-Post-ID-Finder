# Publish Meta Ads Post ID Finder to the Chrome Web Store

Everything needed for the first public release (v1.6.3) in one place: checklist, copy-paste store listing, privacy answers, permission justifications, and a step-by-step publishing guide.

> **One-time placeholders to replace before going live**
>
> | Placeholder | Replace with | Found in |
> | --- | --- | --- |
> | `https://your-domain.com` | Your live landing page origin (no trailing slash) | `site/index.html`, `site/privacy.html`, `site/feedback.html`, `site/thank-you.html`, `site/robots.txt`, `site/sitemap.xml`, `background.js`, `popup.html` |
> | `YOUR_EXTENSION_ID` | The 32-character item ID from the Chrome Web Store dashboard URL | `site/index.html`, `site/privacy.html` |
> | `support@your-domain.com` | A support email you monitor | `site/index.html`, `site/privacy.html`, this file |
>
> `YOUR_EXTENSION_ID` and the public store URL only exist after you create the item in Step 4. Deploy the landing page and privacy policy first (the store listing asks for their URLs), then fill the store URL in after approval.

---

## 1. What is included

| Asset | Path | Spec | Status |
| --- | --- | --- | --- |
| Extension upload package | `dist/meta-ads-post-id-finder-v1.6.3.zip` | ZIP, `manifest.json` at root, runtime files only | Built by `./scripts/package.sh` |
| Store icon | `store/icon-128.png` | 128 × 128 PNG | Ready |
| Screenshot 1 | `store/screenshots/01-post-id-column.png` | 1280 × 800, 24-bit PNG, no alpha | Ready (real capture, redacted) |
| Screenshot 2 | `store/screenshots/02-one-click-copy.png` | 1280 × 800, 24-bit PNG, no alpha | Ready (real capture, redacted) |
| Screenshot 3 | `store/screenshots/03-popup-live-counts.png` | 1280 × 800, 24-bit PNG, no alpha | Ready (real capture, redacted) |
| Small promo tile | `store/promo/small-promo-tile-440x280.png` | 440 × 280, 24-bit PNG, no alpha | Ready |
| Marquee promo tile (optional) | `store/promo/marquee-1400x560.png` | 1400 × 560, 24-bit PNG, no alpha | Ready |
| Landing page | `site/index.html` + `site/styles.css` + `site/assets/` | Static HTML/CSS, no build step | Ready (replace placeholders) |
| Feedback forms | `site/feedback.html`, `site/uninstall-feedback.html`, `site/forms.js`, `site/thank-you.html` | Static HTML + Tally embeds; both redirect to the thank-you page | Ready (replace placeholders) |
| Privacy policy | `site/privacy.html` | Static HTML | Ready (replace placeholders) |
| SEO files | `site/robots.txt`, `site/sitemap.xml`, `site/assets/og-image.png` | Sitemap + 1200 × 630 OG image | Ready (replace domain) |
| Artwork source | `store/promo/promo.html`, `scripts/process-screenshots.py`, `scripts/render-assets.sh` | Crops/redacts real captures; renders promos + OG image | Optional |

### Screenshot order and alt text

Chrome Web Store accepts 1–5 screenshots; this release has 3 real captures. Upload in this exact order. Use the “Alt” column if the dashboard asks for an image description (otherwise keep it for the landing page / accessibility).

| # | File | What it shows | Suggested alt text |
| --- | --- | --- | --- |
| 1 | `01-post-id-column.png` | Ads Manager Ads tab with the new Post ID column outlined in blue | Meta Ads Manager Ads tab with the new Post ID column outlined in blue, showing numeric Facebook post IDs and copy icons |
| 2 | `02-one-click-copy.png` | Close-up of the blue outlined column and the green “Copied” state | Close-up of the Ads Manager table with the new Post ID column outlined in blue; the clicked ID shows a green Copied confirmation |
| 3 | `03-popup-live-counts.png` | Extension popup open over the Ads table with live capture counts and both toggles | The Meta Ads Post ID Finder popup showing Show Post ID column and Copy full ID toggles, plus Ads in view, Post IDs found and Captured in total counts |

> **About the screenshots:** They are cropped from real Meta Ads Manager captures, not HTML recreations. Before saving, `scripts/process-screenshots.py` obscures account and ad names, ad creative thumbnails, the browser URL, and profile photos. It adds a blue outline around the new Post ID column. The raw source captures contain private data and are intentionally **not committed** (`store/source/` is in `.gitignore`); delete them after processing if you do not need to re-run the script.
>
> If you want to add the “Copy full ID” or “Look up” states as extra screenshots (up to 5 total), capture them from the extension in your account, add the new crop + redaction boxes to `scripts/process-screenshots.py`, and update the table above and the gallery in `site/index.html`.

### Re-processing screenshots and re-rendering promo artwork

```sh
# 1. Only if you need to re-crop/redact the source captures:
#    put overview.png, copied.png and popup.png (2940x1912 Retina captures) in store/source/
python3 scripts/process-screenshots.py

# 2. Render the small promo tile, marquee, and OG image from store/screenshots/
./scripts/render-assets.sh
```

Both scripts need `python3` with Pillow; `render-assets.sh` also needs Google Chrome (set `CHROME=/path/to/chrome` if it is elsewhere). `process-screenshots.py` writes `store/screenshots/01-03` and copies them to `site/assets/screenshots/`. `render-assets.sh` writes `store/promo/*.png` and `site/assets/og-image.png` using the real screenshot inside `store/promo/promo.html`.

---

## 2. Before you start (prerequisites)

- [ ] **Google account** you will keep long-term (this becomes the publisher account).
- [ ] **Chrome Web Store developer registration**: one-time **$5 USD** fee at <https://chrome.google.com/webstore/devconsole>.
- [ ] **Contact email verified** and **2-Step Verification enabled** on the Google account.
- [ ] **Publisher verification / identity verification** completed if the dashboard asks for it (name, address, and possibly ID). This is required before you can publish.
- [ ] **EU DSA trader / non-trader declaration** filled in under Account if you plan to distribute in the EU (required by the dashboard; answer truthfully for your situation).
- [ ] **Public landing page** and **public privacy policy URL** (the `site/` folder deployed to HTTPS hosting).
- [ ] **Support email** that you monitor.
- [ ] Latest code committed; tests pass: `node --test tests/core.test.js`.
- [ ] Upload ZIP rebuilt: `./scripts/package.sh` → `dist/meta-ads-post-id-finder-v1.6.3.zip`.

---

## 3. Step-by-step publishing guide

### Step 1: Finalize and deploy the website

1. Pick your domain and email, then replace the two placeholders that exist before publishing across `site/` (leave `YOUR_EXTENSION_ID` for Step 8):
   ```sh
   # Example for macOS. Edit the two values first, then verify with grep.
   sed -i '' 's|https://your-domain.com|https://example.com|g; s|support@your-domain.com|you@example.com|g' site/index.html site/privacy.html site/feedback.html site/thank-you.html site/robots.txt site/sitemap.xml background.js popup.html
   grep -rn "your-domain" site/ background.js popup.html
   ```
   `YOUR_EXTENSION_ID` stays until Step 8; the privacy policy URL and landing page URL are what the store needs now.
2. Deploy the `site/` directory to any static host (GitHub Pages, Cloudflare Pages, Netlify, Vercel, S3). No build step is required. See `site/README.md`.
3. Verify in a private window:
   - `https://your-domain.com/` loads over HTTPS.
   - `https://your-domain.com/privacy.html` loads **without login** and has no `noindex`.
   - `https://your-domain.com/feedback.html` and `https://your-domain.com/uninstall-feedback.html` load the Tally forms, and submitting each lands on `https://your-domain.com/thank-you.html`.
   - `https://your-domain.com/sitemap.xml` and `robots.txt` show the real domain.
   - Open Graph image loads: `https://your-domain.com/assets/og-image.png`.
4. Optional but recommended: add the site to Google Search Console, submit `sitemap.xml`, and run the URL through the Rich Results Test (JSON-LD includes `SoftwareApplication` and `FAQPage`).

### Step 2: Build and test the upload package

```sh
node --test tests/core.test.js
./scripts/package.sh
```

- The script reads the version from `manifest.json` and writes `dist/meta-ads-post-id-finder-v<version>.zip`.
- It includes only runtime files: `manifest.json`, `background.js`, `core.js`, `inject.js`, `content.js`, `styles.css`, `popup.html`, `popup.js`, and `icons/`. It excludes `tests/`, `site/`, `store/`, `scripts/`, and docs.
- Confirm the listing from the script: 12 entries, `manifest.json` at the ZIP root (not inside a subfolder).
- Smoke-test the unpacked extension locally before uploading:
  1. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, choose the repo root.
  2. Open Meta Ads Manager → Ads tab. Confirm the Post ID column appears and copies.
  3. Open the popup: toggles, counts, and “Copy debug info” work.
  4. Toggle full ID; confirm the column widens and copies `PAGEID_POSTID`.
  5. Toggle the column off; confirm it disappears without breaking the table.
  6. Resize the Ad column, scroll horizontally to the last column, check hover/scroll alignment.
  7. Open an ad's Preview when a row says “Look up”, then click again.

### Step 3: Register / open the developer dashboard

1. Go to <https://chrome.google.com/webstore/devconsole> and sign in.
2. Pay the one-time $5 registration fee if you have not already.
3. Complete **Account** setup: verified email, 2FA, publisher verification, and trader/non-trader declaration where shown.
4. Wait for verification to complete (usually same day; identity checks can take longer). You cannot publish items while verification is pending.

### Step 4: Create the item and upload the package

1. Dashboard → **Items** → **+ New item**.
2. Upload `dist/meta-ads-post-id-finder-v1.6.3.zip`.
3. Wait for the upload to process. The dashboard shows the item with a draft status and gives you a 32-character **item ID** in the URL (`.../detail/<ITEM_ID>/...`). Copy that ID; it becomes `YOUR_EXTENSION_ID`.
4. If the dashboard shows errors (manifest, permissions, icon), fix and re-upload before filling the listing.

### Step 5: Store listing tab

Use the values below. Copy-paste blocks are provided so you do not have to retype anything.

| Field | Value |
| --- | --- |
| Product name | `Meta Ads Post ID Finder` |
| Summary (short description, max 132 chars) | See Section 4.1 below |
| Description (max 16,000 chars) | See Section 4.2 below |
| Category | `Productivity` (under Work) |
| Language | `English (United States)` |
| Store icon | Upload `store/icon-128.png` if the dashboard asks |
| Screenshots | Upload the 3 files from `store/screenshots/` in numbered order |
| Small promo tile (optional but recommended) | `store/promo/small-promo-tile-440x280.png` |
| Marquee promo tile (optional) | `store/promo/marquee-1400x560.png` |
| Promo video | Skipped |
| Official URL / Homepage | `https://your-domain.com/` |
| Support URL | `https://your-domain.com/#faq` (or a support page you monitor) |
| Privacy policy URL | `https://your-domain.com/privacy.html` |
| Mature content | No |

Click **Save draft** when done. You can also upload the icon/promo assets from the **Store listing** tab and drag screenshots into the numbered order.

### Step 6: Privacy practices tab

Open the item’s **Privacy** (Privacy practices) tab and fill it with the exact text in Section 5 below. In short:

- **Single purpose:** the extension adds a read-only Post ID column to Ads Manager and copies the clicked ID.
- **Permission justifications:** one for `clipboardWrite`, one for `storage`, one for the two Ads Manager site matches.
- **Remote code:** select **No, I am not using remote code** and paste the explanation.
- **Data usage:** select **none** of the data types. The extension does not transmit data off the device. If a reviewer asks about page content, use the prepared explanation.
- **Certifications:** tick all three Limited Use certifications and agree to the Chrome Web Store User Data Policy.
- **Privacy policy URL:** `https://your-domain.com/privacy.html`.

### Step 7: Distribution tab and submit

1. **Distribution** tab:
   - Visibility: **Public**
   - Regions: **All regions** (or choose your target markets)
   - Pricing: **Free**, with no in-app purchases or payments profile needed.
2. Open **Account** / **Contact** fields and confirm the verified email is the one you want review emails sent to.
3. If there is a **Review notes / notes for reviewer** field, add:
   > No login is required. The extension only adds a read-only column to Meta Ads Manager and copies Post IDs when clicked. It makes no network requests and collects no data. Screenshots use fictional sample data. Test steps: load the unpacked package, open adsmanager.facebook.com, go to Ads, click a Post ID in the new column, open the toolbar popup.
4. Click **Submit for review**.
5. First review typically takes **1–3 business days** (can be longer for a new developer account). You will get an email and the item status changes in the dashboard. Do not resubmit duplicates while it is “Pending review”.

### Step 8: After approval, go live

1. The item status becomes **Published**. Open the public listing (the dashboard links to it) and copy the full store URL, which looks like:
   `https://chromewebstore.google.com/detail/meta-ads-post-id-finder/YOUR_EXTENSION_ID`
2. Replace every remaining `YOUR_EXTENSION_ID` in `site/index.html` and `site/privacy.html` with the real ID, then redeploy `site/`. Verify every “Add to Chrome” button opens the live listing.
3. Test the live listing:
   - Open the store listing in a private Chrome window and click **Add to Chrome**.
   - Open Meta Ads Manager → Ads tab in a fresh profile; confirm the column appears.
   - Click an ID → “Copied”; paste into a text field to confirm.
   - Open the popup → counts and both toggles work.
   - Reload the tab, close/reopen, and check again.
4. Update the store listing **Support URL** / **Homepage URL** if your final URLs differ from the draft.
5. Tag the release in git:
   ```sh
   git tag v1.6.3
   git push --tags
   ```
   (Only push the tag if the repo is public and you want the release recorded.)
6. Optional: submit `https://your-domain.com/sitemap.xml` to Google Search Console if you have not already.

---

## 4. Store listing copy (copy-paste)

### 4.1 Summary (short description, max 132 characters)

```text
See every ad's Facebook Post ID in Meta Ads Manager and copy it in one click. Full Page_Post ID toggle. Private by design.
```

Character count: 122 (limit 132).

### 4.2 Description

```text
Meta Ads Post ID Finder adds a Facebook Post ID column to the Ads table in Meta Ads Manager, so you can copy an ad's post ID in one click instead of digging through Preview links.

WHO IT'S FOR
Media buyers, agencies, and anyone who duplicates ads or reuses existing Facebook and Instagram posts in Meta Ads Manager.

WHAT IT DOES
- Post ID column: appears beside Ad name in the Ads table, scrolls with your metrics, and keeps Meta's frozen Ad column sticky and resizable.
- One-click copy: click any Post ID to copy it. The button confirms with a green "Copied" state tied to that row.
- Post ID or full ID: copy the numeric post ID by default, or turn on "Copy full ID (page and post)" in the popup to copy the full PAGEID_POSTID pair.
- Honest "Look up": if an ID has not been captured yet, the column says "Look up" instead of guessing. Open the ad's Preview, then click again. A wrong ID is worse than none.
- Live status in the popup: see ads in view, Post IDs found, and total captured in the current tab. Hide the column or switch ID format any time.

HOW IT WORKS
1. Install the extension and reload Meta Ads Manager.
2. Open the Ads tab. A Post ID column appears after Ad name.
3. Click an ID to copy it.

PRIVACY
Everything stays in your browser. There are no servers, no analytics, no ads, and no network requests. Captured Post IDs are kept in memory for the open tab only. Your two popup preferences are saved with Chrome storage sync. The clipboard is written only when you click an ID.

COMPATIBILITY
- Desktop Chrome 111 or newer.
- Runs only on adsmanager.facebook.com and facebook.com/adsmanager.
- Meta Ads Manager's interface can change. If Meta updates its table, the extension shows "Look up" or nothing rather than a wrong ID, and updates are released through the Chrome Web Store.

DISCLAIMER
Meta Ads Post ID Finder is an independent tool and is not affiliated with or endorsed by Meta Platforms, Inc. Facebook and Meta are trademarks of Meta Platforms, Inc.

Support: support@your-domain.com
Privacy policy: https://your-domain.com/privacy.html
```

> Before pasting the last two lines, replace `support@your-domain.com` and `https://your-domain.com` with your real support email and domain.

### 4.3 Category, language, and URLs

| Field | Value |
| --- | --- |
| Category | Productivity |
| Language | English (United States) |
| Official URL / Homepage | `https://your-domain.com/` |
| Support URL | `https://your-domain.com/#faq` |
| Privacy policy URL | `https://your-domain.com/privacy.html` |

---

## 5. Privacy practices tab (copy-paste answers)

### 5.1 Single purpose description

```text
Meta Ads Post ID Finder adds a read-only Post ID column to the Ads table in Meta Ads Manager and copies the selected ad's Facebook Post ID to the clipboard when the user clicks it.
```

### 5.2 Permission justifications

**`clipboardWrite`**

```text
Used only to copy the Facebook Post ID the user clicked in the Post ID column. The extension writes this ID to the clipboard; it never reads the clipboard.
```

**`storage`**

```text
Used to save two user preferences: whether the Post ID column is shown and whether to copy the full PAGEID_POSTID pair. These use chrome.storage.sync. No ad data, post IDs, or browsing data is stored.
```

**Host access / site access for `https://adsmanager.facebook.com/*` and `https://www.facebook.com/adsmanager/*`** (if the dashboard shows a host permission justification)

```text
Content scripts run only on Meta Ads Manager pages (adsmanager.facebook.com and facebook.com/adsmanager) to draw the Post ID column in the Ads table and to read the page's own already-loaded ad data locally in the browser to find Facebook Post IDs. The extension does not access any other website and does not modify Meta's requests or responses.
```

**`scripting` / `activeTab` / `tabs`:** not requested. Do not add justifications for permissions the manifest does not use.

### 5.3 Remote code

- Question: “Are you using remote code?”
- Answer: **No, I am not using remote code.**

Explanation (if a text box is shown):

```text
All code (manifest.json, background.js, core.js, inject.js, content.js, popup.html, popup.js, styles.css, and icons) is bundled in the uploaded package. The extension does not load or execute any remote script, eval, or external resource.
```

### 5.4 Data usage

- “What user data do you plan to collect from users now or in the future?” → **Select none** (no checkboxes). The extension does not transmit any data off the user's device.
- If you prefer / the dashboard asks for an explanation of local handling, use:

```text
Meta Ads Post ID Finder does not collect or transmit user data. It reads Meta Ads Manager's own page content and already-loaded responses locally in the browser only to find the Facebook Post ID for ads shown in the current Ads table. That data stays in memory for the open tab, is never sent off the device, is not stored persistently, and is never sold or shared. Optional feedback and uninstall forms are regular pages on the project's website, embedded from Tally; they open only when the user clicks the feedback link or uninstalls the extension, and answers are submitted by the user directly to Tally, not by the extension.
```

- Certifications: tick all:
  - [x] I do not sell or transfer user data to third parties, outside of the approved use cases.
  - [x] I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
  - [x] I do not use or transfer user data to determine creditworthiness or for lending purposes.
  - [x] I have read and agree to the Chrome Web Store User Data Policy (and the Limited Use requirements).

### 5.5 Privacy policy URL

```text
https://your-domain.com/privacy.html
```

---

## 6. Step 9: Future updates (v1.6.3 and beyond)

1. Make code changes and add/update tests in `tests/core.test.js`.
2. Bump `version` in `manifest.json` (must be greater than the published version, e.g. `1.6.3`). Follow `AGENTS.md` for extension changes.
3. Run:
   ```sh
   node --test tests/core.test.js
   ./scripts/package.sh
   ```
4. In the developer dashboard, open the item → **Package** → **Upload new package** → choose the new `dist/meta-ads-post-id-finder-v<version>.zip`.
5. Update the store listing if features/screenshots/promos changed. If the UI changed, capture new screenshots, update `scripts/process-screenshots.py`, then run `python3 scripts/process-screenshots.py` and `./scripts/render-assets.sh`; redeploy `site/`.
6. Click **Submit for review**. Existing users receive the update automatically after approval.
7. In `store/PUBLISHING.md` and `site/index.html` JSON-LD `softwareVersion`, update the version number so docs stay accurate.

---

## 7. Common review issues and fixes

| Problem | Likely cause | Fix |
| --- | --- | --- |
| Rejected: “Broad host permissions / insufficient justification” | Host access justification missing or vague | Use the exact host justification in 5.2; it names the two Ads Manager URLs and the reason. Do not add extra hosts to `manifest.json`. |
| Rejected: “Privacy policy missing / not accessible” | Privacy URL returns 404, requires login, or is a Google Doc with restricted access | Deploy `site/privacy.html` publicly over HTTPS, open it in a private window, and paste the final URL. |
| Rejected: “Remote code” | Remote code selected Yes or explanation contradicts the package | Select **No** and use the explanation in 5.3. The package has no remote scripts or external resources. |
| Rejected: “Single purpose unclear” | Description lists unrelated features | Use the single purpose text in 5.1. The extension only draws the Post ID column and copies IDs. |
| Rejected: “Screenshots misleading / do not match functionality” | Screenshots from a different UI or showing features that do not exist | Use the 3 screenshots in `store/screenshots/` as-is, or capture new ones from the actual extension. Keep the listed order. |
| Rejected: trademark / impersonation concern | “Meta” in the name could be read as official | The listing includes a non-affiliation disclaimer and the icon is not Meta's logo. If review still objects, respond in the appeal / resubmit with the name “Post ID Finder for Meta Ads Manager” consistently in `manifest.json`, listing, and landing page. |
| Verification delayed | Google account has no 2FA or identity verification unfinished | Complete 2FA and publisher/identity verification in the dashboard **Account** area. |
| Can't find the item URL | Item is still in draft or pending review | Only published items get a public URL. The item ID in the dashboard URL is enough to fill `YOUR_EXTENSION_ID` after approval. |

---

## 8. Quick checklist

- [ ] Placeholders replaced in `site/` (domain, support email; store ID after approval)
- [ ] `site/` deployed over HTTPS; landing page + `privacy.html` + feedback/uninstall forms + `thank-you.html` + `og-image.png` load in a private window
- [ ] `node --test tests/core.test.js` passes
- [ ] `./scripts/package.sh` created `dist/meta-ads-post-id-finder-v1.6.3.zip`
- [ ] Unpacked smoke test passed in Chrome on Meta Ads Manager
- [ ] Developer account: $5 paid, email verified, 2FA on, identity/publisher verification complete
- [ ] New item created and ZIP uploaded
- [ ] Store listing: summary, description, category, language, icon, 3 screenshots, small promo tile, URLs
- [ ] Privacy tab: single purpose, permission justifications, remote code = No, data usage = none, certifications ticked, privacy URL
- [ ] Distribution: Public, all regions, Free
- [ ] Review notes added (if field exists)
- [ ] Submitted for review
- [ ] Approved → store URL + item ID put into `site/` and redeployed
- [ ] Live install test from the public listing passed
- [ ] Git tag `v1.6.3` created
