"""Automatic hero-image preparation for product uploads.

Pipeline (runs on upload, in the admin serializer):

1. If the uploaded image already has real transparency → keep it untouched.
2. Otherwise generate a background-removed, transparent version.
3. Auto-crop to the product's bounding box so every product has a consistent
   visual footprint in the hero (normalization), regardless of how much empty
   margin the original photo had.

Engine selection is automatic: if `rembg` (a high-quality ML matter) is
installed it is used; otherwise a dependency-free Pillow colour-key remover is
used as a fallback. Either way the public API is the same and the frontend
needs no changes.

The function is intentionally fail-safe: if anything goes wrong, or the result
looks implausible (almost everything or almost nothing removed), it returns
``None`` so the caller keeps the original image rather than serving a broken
one.
"""
import logging
from io import BytesIO

from PIL import Image, ImageChops, ImageFilter

logger = logging.getLogger("goldshop")

# Tuning for the Pillow fallback remover.
_COLOR_TOLERANCE = 46      # how close to the sampled bg colour counts as "background"
_FEATHER_RADIUS = 1.4      # soften the cut edge so it doesn't look stamped-out
_CROP_PADDING_RATIO = 0.04 # breathing room around the cropped product
_MIN_OPAQUE = 0.04         # <4% kept  -> removal ate the product, bail
_MAX_OPAQUE = 0.985        # >98.5% kept -> nothing was a background, bail


def image_has_transparency(img: Image.Image) -> bool:
    """True when the image actually contains transparent pixels."""
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        alpha = img.convert("RGBA").getchannel("A")
        lo, _ = alpha.getextrema()
        return lo < 255
    return False


def _estimate_bg_color(rgb: Image.Image) -> tuple[int, int, int]:
    """Estimate the background colour from the four corners (median per channel)."""
    w, h = rgb.size
    box = max(2, min(w, h) // 25)
    corners = [(0, 0), (w - box, 0), (0, h - box), (w - box, h - box)]
    means = []
    for x0, y0 in corners:
        region = rgb.crop((x0, y0, x0 + box, y0 + box))
        px = list(region.getdata())
        n = len(px)
        means.append((
            sum(p[0] for p in px) // n,
            sum(p[1] for p in px) // n,
            sum(p[2] for p in px) // n,
        ))
    return tuple(sorted(c[i] for c in means)[len(means) // 2] for i in range(3))  # type: ignore


def _remove_bg_pillow(img: Image.Image) -> Image.Image:
    """Dependency-free background removal by keying out the sampled bg colour."""
    rgba = img.convert("RGBA")
    rgb = rgba.convert("RGB")
    w, h = rgb.size
    bg = _estimate_bg_color(rgb)

    r, g, b = rgb.split()
    flat = lambda v: Image.new("L", (w, h), v)
    # Per-pixel distance to the bg colour = max abs channel difference.
    dist = ImageChops.lighter(
        ImageChops.lighter(
            ImageChops.difference(r, flat(bg[0])),
            ImageChops.difference(g, flat(bg[1])),
        ),
        ImageChops.difference(b, flat(bg[2])),
    )
    # Background (small distance) -> transparent; product (large) -> opaque.
    mask = dist.point(lambda d: 255 if d >= _COLOR_TOLERANCE else 0)
    mask = mask.filter(ImageFilter.GaussianBlur(_FEATHER_RADIUS))
    rgba.putalpha(mask)
    return rgba


def _remove_bg(img: Image.Image) -> Image.Image:
    """Use rembg if available (best quality), else the Pillow fallback."""
    try:
        from rembg import remove  # type: ignore

        out = remove(img.convert("RGBA"))
        return out if isinstance(out, Image.Image) else Image.open(BytesIO(out)).convert("RGBA")
    except Exception:
        return _remove_bg_pillow(img)


def _autocrop(rgba: Image.Image) -> Image.Image:
    """Crop to the opaque bounding box (+ small padding) to normalize footprint."""
    bbox = rgba.getchannel("A").getbbox()
    if not bbox:
        return rgba
    pad = int(max(rgba.size) * _CROP_PADDING_RATIO)
    left = max(0, bbox[0] - pad)
    top = max(0, bbox[1] - pad)
    right = min(rgba.size[0], bbox[2] + pad)
    bottom = min(rgba.size[1], bbox[3] + pad)
    return rgba.crop((left, top, right, bottom))


def _opaque_ratio(rgba: Image.Image) -> float:
    w, h = rgba.size
    if not (w and h):
        return 0.0
    opaque = rgba.getchannel("A").point(lambda a: 255 if a > 128 else 0)
    return opaque.histogram()[255] / (w * h)


def process_to_transparent(file) -> "BytesIO | None":
    """Return a background-removed, auto-cropped transparent PNG for ``file``.

    Returns ``None`` when the upload is already transparent (use as-is) or when
    removal looks implausible (so the caller falls back to the original).
    """
    try:
        img = Image.open(file)
        img.load()
    except Exception as exc:
        logger.warning("[hero-image] could not open upload: %s", exc)
        return None

    if image_has_transparency(img):
        return None  # already transparent — use exactly as uploaded

    try:
        rgba = _remove_bg(img)
        ratio = _opaque_ratio(rgba)
        if ratio < _MIN_OPAQUE or ratio > _MAX_OPAQUE:
            logger.info("[hero-image] bg removal skipped (opaque ratio %.2f)", ratio)
            return None
        rgba = _autocrop(rgba)
        out = BytesIO()
        rgba.save(out, format="PNG", optimize=True)
        out.seek(0)
        return out
    except Exception as exc:
        logger.warning("[hero-image] processing failed, keeping original: %s", exc)
        return None
