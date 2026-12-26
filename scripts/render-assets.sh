#!/usr/bin/env bash
# Re-renders the Chrome Web Store promo tiles and the landing page OG image from
# real, redacted screenshots (store/screenshots/) using store/promo/promo.html.
# Requires Google Chrome (or Chromium) and python3 with Pillow.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
if [ ! -x "$CHROME" ]; then
  echo "Chrome not found at: $CHROME (set CHROME=/path/to/chrome)" >&2
  exit 1
fi

PROMO_URL="file://$ROOT/store/promo/promo.html"
SMALL="$ROOT/store/promo/small-promo-tile-440x280.png"
MARQUEE="$ROOT/store/promo/marquee-1400x560.png"
OG="$ROOT/site/assets/og-image.png"

for f in 02-one-click-copy.png 01-post-id-column.png 03-popup-live-counts.png; do
  if [ ! -f "$ROOT/store/screenshots/$f" ]; then
    echo "Missing store/screenshots/$f — run: python3 scripts/process-screenshots.py" >&2
    exit 1
  fi
done

shot() { # width height url output
  local w="$1" h="$2" url="$3" out="$4"
  mkdir -p "$(dirname "$out")"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --no-first-run --no-default-browser-check \
    --force-device-scale-factor=1 --virtual-time-budget=2000 \
    --window-size="$w,$h" --screenshot="$out" "$url" >/dev/null 2>&1
}

# Chrome enforces a ~500px minimum window width, so the 440px tile is drawn at
# the left of a 500x280 canvas and the extra 60px is cropped off afterwards.
shot 500 280 "$PROMO_URL?type=small" "$SMALL"
shot 1400 560 "$PROMO_URL?type=marquee" "$MARQUEE"
shot 1200 630 "$PROMO_URL?type=og" "$OG"

python3 - "$SMALL" "$MARQUEE" "$OG" <<'PY'
import sys
from pathlib import Path
from PIL import Image

for raw, size in zip(sys.argv[1:], [(440, 280), (1400, 560), (1200, 630)]):
    path = Path(raw)
    im = Image.open(path).convert("RGB")
    if im.size != size:
        im = im.crop((0, 0, size[0], size[1]))
    im.save(path, "PNG", optimize=True)
    print(f"{path.name}: {im.size[0]}x{im.size[1]} {im.mode}")
PY

echo "Rendered promo tiles and site/assets/og-image.png."
