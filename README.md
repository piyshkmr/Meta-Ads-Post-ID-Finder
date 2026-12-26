# Ads Manager Inline Post ID

## Load it
1. Unzip. Open `chrome://extensions` and turn on Developer mode.
2. Click Load unpacked and pick this folder.
3. Reload Ads Manager and open the Ads tab.

## Use it
- Post ID column: sits after Ad and scrolls with the other columns. Click to copy. Resize the Ad column as usual.
- Look up: rechecks captured data. It never guesses. If it fails, open the ad's Preview (this may load its data) and click again. It does not click through Preview/Share for you.

Test: `node --test tests/core.test.js`

## Privacy
Everything stays in your browser. Nothing is sent anywhere.

Developers and AI agents: see AGENTS.md.
