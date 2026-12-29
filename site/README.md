# Landing page (`site/`)

Static, dependency-free marketing site for Meta Ads Post ID Finder. Open `site/index.html` directly in a browser, or deploy the whole folder to any static host (GitHub Pages, Cloudflare Pages, Netlify, Vercel, S3, etc.).

Public URLs are extensionless (`/`, `/privacy`, `/feedback`, `/uninstall-feedback`, `/thank-you`). The files on disk keep `.html`; Cloudflare Pages serves `/privacy` from `privacy.html`, and `_redirects` permanently redirects old `.html` URLs to the clean ones.

```
site/
  index.html                 Landing page (SEO meta, Open Graph, JSON-LD: SoftwareApplication + FAQPage)
  privacy.html               Privacy policy (required link for the Chrome Web Store listing)
  feedback.html              Feedback form page (Tally embed), opened by the popup's “Send feedback” link
  uninstall-feedback.html    Uninstall feedback form page (Tally embed), opened by Chrome after uninstall
  thank-you.html             Thank-you page shown after either form is submitted
  forms.js                   Redirects form pages to /thank-you on Tally.FormSubmitted
  styles.css                 Shared styles for all pages
  _redirects                 Cloudflare Pages redirects: old *.html URLs -> clean URLs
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

Both forms redirect to `/thank-you` when Tally sends its `Tally.FormSubmitted` postMessage (`forms.js`), so no Tally redirect setting is required. The extension itself opens:
- `https://meta-ads-post-id-finder.piyushkumar.me/feedback` from the popup (edit in `../popup.html`)
- `https://meta-ads-post-id-finder.piyushkumar.me/uninstall-feedback` after uninstall (edit in `../background.js`)

## Before you deploy

The site origin (`https://meta-ads-post-id-finder.piyushkumar.me`) and support email (`piyushkumar2198@gmail.com`) are already configured. Only the store placeholder remains:

| Placeholder | Replace with | Where |
| --- | --- | --- |
| `YOUR_EXTENSION_ID` | The 32-character ID from your Chrome Web Store item URL | `index.html`, `privacy.html`, `thank-you.html` |

Check nothing was missed:

```sh
grep -rn "YOUR_EXTENSION_ID" site/ background.js popup.html
```

> The store link can only be filled in after the Chrome Web Store gives you the public item URL. Until then the CTA points to a placeholder URL. A common flow is: publish the site with the privacy policy URL first (the store listing asks for it), then submit the extension, then update the store URL and `YOUR_EXTENSION_ID` once the item is approved.

## Deploy to Cloudflare

The repo's `wrangler.toml` deploys `site/` as a Worker with static assets (Workers Builds). There is no build step.

### Option A: Git integration (auto-deploy on push)

1. Push this repo to GitHub/GitLab.
2. In the Cloudflare dashboard create a Worker connected to the repo (**Workers & Pages → Create → Connect to Git**).
3. Set:
   - **Build command:** leave empty (or `exit 0`)
   - **Deploy command:** `npx wrangler deploy` (the default)
   - **Root directory:** `/` (repo root, so `wrangler.toml` and `site/` are found)
4. Click **Save and Deploy**. `wrangler.toml` points `[assets]` at `./site`, so Cloudflare serves `site/index.html` at `/` and `site/privacy.html` at `/privacy`.
5. Open the Worker → **Settings → Domains & Routes → Add custom domain** → `meta-ads-post-id-finder.piyushkumar.me`. If the domain's DNS is on Cloudflare, the record is added automatically; otherwise add the CNAME Cloudflare shows at your DNS provider.

If you are instead using a **Cloudflare Pages** project (which asks for a build output directory rather than a deploy command), set build command empty (or `exit 0`), build output directory `site`, and use `wrangler pages deploy` for CLI deploys instead of `wrangler deploy`.

### Option B: Direct upload from your machine (no Git)

From the repo root:

```sh
npx wrangler deploy
```

This reads `wrangler.toml` and uploads `./site`. The first run asks you to log in to Cloudflare and creates the Worker; later runs upload a new deployment.

### After deploying

1. `https://meta-ads-post-id-finder.piyushkumar.me/` loads over HTTPS, and `/privacy`, `/feedback`, `/uninstall-feedback` and `/thank-you` work. Old `*.html` URLs redirect to the clean URLs via `_redirects`.
2. Clean URLs use Cloudflare's default static-asset HTML handling (`auto-trailing-slash`), so `/privacy` maps to `privacy.html`.
3. Open `/feedback` and submit a test response; confirm it lands on `/thank-you`. Repeat for `/uninstall-feedback`.
4. Submit `https://meta-ads-post-id-finder.piyushkumar.me/sitemap.xml` in Google Search Console.
5. Check the canonical and Open Graph URLs point to your real domain.
6. Check `robots.txt` points to the real sitemap URL.
7. Validate structured data with Google's Rich Results Test (SoftwareApplication + FAQPage).

Other hosts work the same way because there is no build step: GitHub Pages serves the `site/` folder, Netlify/Vercel use publish directory `site`, or drag `site/` onto Netlify Drop. On hosts without automatic clean URLs, enable pretty URLs or keep the `_redirects` rules (Netlify also understands `_redirects`).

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
