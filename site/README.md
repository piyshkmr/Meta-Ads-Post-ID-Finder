# Landing page (`site/`)

Static, dependency-free marketing site for Meta Ads Post ID Finder. Open `site/index.html` directly in a browser, or deploy the whole folder to any static host (GitHub Pages, Cloudflare Pages, Netlify, Vercel, S3, etc.).

```
site/
  index.html                 Landing page (SEO meta, Open Graph, JSON-LD: SoftwareApplication + FAQPage)
  privacy.html               Privacy policy (required link for the Chrome Web Store listing)
  feedback.html              Feedback form page (Tally embed), opened by the popup's “Send feedback” link
  uninstall-feedback.html    Uninstall feedback form page (Tally embed), opened by Chrome after uninstall
  thank-you.html             Thank-you page shown after either form is submitted
  forms.js                   Redirects form pages to thank-you.html on Tally.FormSubmitted
  styles.css                 Shared styles for all pages
  robots.txt
  sitemap.xml
  assets/
    og-image.png             1200x630 social share image
    icons/                    Favicon + touch icon
    screenshots/              3 store screenshots (1280x800, cropped/redacted from real captures)
```

The form pages are `noindex` and intentionally left out of `sitemap.xml`. They load Tally's widget script and embed forms:
- Feedback: `https://tally.so/r/8Ne9a5`
- Uninstall feedback: `https://tally.so/r/gb4BdO`

Both forms redirect to `thank-you.html` when Tally sends its `Tally.FormSubmitted` postMessage (`forms.js`), so no Tally redirect setting is required. The extension itself opens:
- `https://your-domain.com/feedback.html` from the popup (edit in `../popup.html`)
- `https://your-domain.com/uninstall-feedback.html` after uninstall (edit in `../background.js`)

## Before you deploy

Replace these placeholders in `site/`:

| Placeholder | Replace with | Where |
| --- | --- | --- |
| `https://your-domain.com` | Your real site URL (no trailing slash) | `index.html`, `privacy.html`, `feedback.html`, `thank-you.html`, `robots.txt`, `sitemap.xml`, and `../background.js`, `../popup.html` |
| `YOUR_EXTENSION_ID` | The 32-character ID from your Chrome Web Store item URL | `index.html`, `privacy.html`, `thank-you.html` |
| `support@your-domain.com` | A support email you monitor | `index.html`, `privacy.html` |

Quick replace from the repo root (edit values first):

```sh
# macOS sed
sed -i '' 's|https://your-domain.com|https://example.com|g; s|YOUR_EXTENSION_ID|abcdefghijklmnopabcdefghijklmnop|g; s|support@your-domain.com|you@example.com|g' site/index.html site/privacy.html site/feedback.html site/thank-you.html site/robots.txt site/sitemap.xml background.js popup.html
```

Check nothing was missed:

```sh
grep -rn "your-domain\|YOUR_EXTENSION_ID" site/ background.js popup.html
```

> The store link can only be filled in after the Chrome Web Store gives you the public item URL. Until then the CTA points to a placeholder URL. A common flow is: publish the site with the privacy policy URL first (the store listing asks for it), then submit the extension, then update the store URL and `YOUR_EXTENSION_ID` once the item is approved.

## Deploy

Any static hosting works because there is no build step:

- **GitHub Pages**: push the repo and serve the `site/` folder from a branch (or copy `site/` to `docs/`), then add your custom domain.
- **Cloudflare Pages / Netlify / Vercel**: connect the repo and set the output/publish directory to `site`.
- **Manual**: drag the `site/` folder onto Netlify Drop or upload it to any static host.

After deploying:

1. `https://your-domain.com/` loads over HTTPS, and `privacy.html`, `feedback.html`, `uninstall-feedback.html` and `thank-you.html` work.
2. Open `feedback.html` and submit a test response; confirm it lands on `thank-you.html`. Repeat for `uninstall-feedback.html`.
3. Submit `https://your-domain.com/sitemap.xml` in Google Search Console.
4. Check the canonical and Open Graph URLs point to your real domain.
5. Check `robots.txt` points to the real sitemap URL.
6. Validate structured data with Google's Rich Results Test (SoftwareApplication + FAQPage).

## Screenshots, promo tiles, and OG image

The screenshots and promo artwork are built from real Meta Ads Manager captures (not fake UI mockups). The raw captures contain private account data and are **not committed** (`store/source/` is gitignored).

```sh
# Only needed when re-cropping/redacting raw captures placed in store/source/:
# overview.png, copied.png, popup.png (2940x1912)
python3 scripts/process-screenshots.py

# Render small promo tile, marquee, and site/assets/og-image.png from store/screenshots/
./scripts/render-assets.sh
```

`process-screenshots.py` needs `python3` with Pillow and writes `store/screenshots/01-post-id-column.png`, `02-one-click-copy.png`, `03-popup-live-counts.png` plus copies in `site/assets/screenshots/`. It obscures account and ad names, ad creative thumbnails, the browser URL, and profile photos. It also adds a blue outline around the new Post ID column. `render-assets.sh` needs Google Chrome (set `CHROME=/path/to/chrome` if it is elsewhere) and Pillow; it uses the real screenshot inside `store/promo/promo.html`.
