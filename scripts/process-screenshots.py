#!/usr/bin/env python3
"""Build the Chrome Web Store screenshots from real Ads Manager captures.

Raw captures are private and are NOT committed. Put them in `store/source/` as:

    overview.png   Ads tab with the Post ID column (no click)
    copied.png     Ads tab right after clicking a Post ID (green "Copied")
    popup.png      Ads tab with the extension popup open

Then run `python3 scripts/process-screenshots.py`.

The script crops each capture to the 16:10 store aspect ratio, redacts account
and ad names, creative thumbnails, and profile photos, then highlights the
Post ID column before saving:

    store/screenshots/01-post-id-column.png   (1280x800, RGB)
    store/screenshots/02-one-click-copy.png   (1280x800, RGB)
    store/screenshots/03-popup-live-counts.png (1280x800, RGB)
    site/assets/screenshots/*.png             (copies for the landing page)

Requires Python 3 and Pillow. All coordinates are in the 2x Retina source
pixels (2940x1912). If you capture new screenshots with a different window
size or layout, update the boxes below.
"""

from pathlib import Path
import shutil
import sys

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "store" / "source"
STORE_OUT = ROOT / "store" / "screenshots"
SITE_OUT = ROOT / "site" / "assets" / "screenshots"

# Source pixel boxes (left, top, right, bottom) for a 16:10 crop.
CROPS = {
    "overview": ("overview.png", (0, 312, 2234, 1708)),
    "copied": ("copied.png", (110, 540, 1790, 1590)),
    "popup": ("popup.png", (894, 140, 2940, 1419)),
}

# Account switcher in the Meta header (name + avatar) on overview.png.
ACCOUNT_REDACTIONS = [
    (244, 336, 312, 408),  # profile photo
    (392, 344, 750, 404),  # "Name - Ad Account..." text
]

# Ad creative thumbnails in the Ad column (both overview.png and copied.png).
# (left, top, right, bottom) per row.
THUMBNAIL_REDACTIONS = [
    (433, 973, 512, 1048),
    (433, 1064, 512, 1139),
    (433, 1156, 512, 1231),
    (433, 1248, 512, 1323),
    (433, 1340, 512, 1415),
    (433, 1432, 512, 1497),
]

# Ad names and hover controls in the frozen Ad column, never the Post IDs.
AD_NAME_REDACTIONS = [
    (525, 956, 1134, 1050),
    (525, 1050, 1134, 1142),
    (525, 1142, 1134, 1234),
    (525, 1234, 1134, 1326),
    (525, 1326, 1134, 1418),
    (525, 1418, 1134, 1505),
]

# The Post ID column bounds in the raw captures, from the header through rows.
POST_ID_COLUMN = (1135, 832, 1553, 1505)

# Redactions on popup.png: the visible Ads Manager URL, the Chrome profile
# avatar, and the Meta profile avatar.
POPUP_REDACTIONS = [
    ((894, 146, 2090, 230), 13),   # Ads Manager URL / act / business_id
    ((2780, 155, 2875, 248), 12),  # Chrome profile photo
    ((2760, 327, 2850, 422), 12),  # Meta profile photo
]

OUTPUTS = [
    ("overview", "01-post-id-column.png", True, True),
    ("copied", "02-one-click-copy.png", False, True),
    ("popup", "03-popup-live-counts.png", False, False),
]


def rounded_mask(size, radius):
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, size[0] - 1, size[1] - 1], radius=radius, fill=255
    )
    return mask


def mosaic(im, box, block=11, radius=8):
    """Pixelate a rectangle so text/faces are unreadable."""
    region = im.crop(box)
    w, h = region.size
    small = region.resize(
        (max(1, w // block), max(1, h // block)), Image.BILINEAR
    )
    pixelated = small.resize((w, h), Image.NEAREST)
    im.paste(pixelated, (box[0], box[1]), rounded_mask((w, h), radius))


def blur(im, box, radius=10, corner=8):
    region = im.crop(box).filter(ImageFilter.GaussianBlur(radius))
    im.paste(region, (box[0], box[1]), rounded_mask(region.size, corner))


def main():
    missing = [f for f, _ in CROPS.values() if not (SRC / f).exists()]
    if missing:
        print(
            "Missing raw captures in store/source/: " + ", ".join(missing),
            file=sys.stderr,
        )
        print(
            "Add overview.png, copied.png and popup.png (they are gitignored).",
            file=sys.stderr,
        )
        return 1

    STORE_OUT.mkdir(parents=True, exist_ok=True)
    SITE_OUT.mkdir(parents=True, exist_ok=True)

    for key, filename, account, thumbs in OUTPUTS:
        src_name, box = CROPS[key]
        im = Image.open(SRC / src_name).convert("RGB")

        if account:
            for rect in ACCOUNT_REDACTIONS:
                mosaic(im, rect)
        if thumbs:
            for rect in THUMBNAIL_REDACTIONS:
                blur(im, rect, radius=9)
            for rect in AD_NAME_REDACTIONS:
                row_color = im.getpixel((390, (rect[1] + rect[3]) // 2))
                ImageDraw.Draw(im).rectangle(rect, fill=row_color)
        if key == "popup":
            for rect, radius in POPUP_REDACTIONS:
                blur(im, rect, radius)

        crop = im.crop(box)
        # Guard the 16:10 aspect ratio if a box is edited later.
        target_ratio = 16 / 10
        ratio = crop.width / crop.height
        if abs(ratio - target_ratio) > 0.01:
            raise SystemExit(
                f"{key}: crop {crop.size} is {ratio:.3f}, expected 1.600"
            )

        out = crop.resize((1280, 800), Image.LANCZOS)
        if key in ("overview", "copied", "popup"):
            scale = 1280 / crop.width
            left, top, right, bottom = POST_ID_COLUMN
            bottom = min(bottom, box[3])
            column_box = (
                round((left - box[0]) * scale),
                round((top - box[1]) * scale),
                round((right - box[0]) * scale),
                round((bottom - box[1]) * scale),
            )
            ImageDraw.Draw(out).rectangle(column_box, outline="#0866ff", width=5)

        store_path = STORE_OUT / filename
        out.save(store_path, "PNG", optimize=True)
        out.save(SITE_OUT / filename, "PNG", optimize=True)
        print(f"wrote {store_path.relative_to(ROOT)} and site copy")

    # Remove stale files from older sets so nothing fake is left behind.
    keep = {name for _, name, _, _ in OUTPUTS}
    for folder in (STORE_OUT, SITE_OUT):
        for path in folder.glob("*.png"):
            if path.name not in keep:
                path.unlink()
                print(f"removed stale {path.relative_to(ROOT)}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
