"""Repair product images whose stored path is missing a file extension.

Background
----------
Some products were saved with an extension-less filename (e.g.
``products/rings-1``). ``image.url`` therefore returned ``/media/products/rings-1``,
which has no ``.jpg``/``.png``/``.webp`` suffix, so ``mimetypes`` can't determine
the type and browsers won't render it.

This command detects each file's real format from its *magic bytes*, renames the
file on disk to include the correct extension, and updates ``Product.image`` to
match — losslessly. It is **dry-run by default**; pass ``--apply`` to write
changes. Re-running is safe (already-fixed records are skipped).

    python manage.py repair_image_extensions            # preview
    python manage.py repair_image_extensions --apply     # perform
"""

from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand

from products.models import Product

KNOWN_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}


def detect_extension(path: Path):
    """Return the correct extension for an image file from its magic bytes."""
    try:
        with path.open("rb") as fh:
            head = fh.read(12)
    except OSError:
        return None
    if head.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return ".webp"
    if head[:6] in (b"GIF87a", b"GIF89a"):
        return ".gif"
    return None


def _unique_target(media_root: Path, base_name: str, ext: str) -> str:
    """Return a relative name '<base><ext>' that doesn't collide on disk."""
    candidate = f"{base_name}{ext}"
    if not (media_root / candidate).exists():
        return candidate
    i = 1
    while (media_root / f"{base_name}-{i}{ext}").exists():
        i += 1
    return f"{base_name}-{i}{ext}"


class Command(BaseCommand):
    help = "Add missing file extensions to product image paths (safe, dry-run by default)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Actually rename files and update the DB (default: dry-run preview).",
        )

    def handle(self, *args, **options):
        apply = options["apply"]
        media_root = Path(settings.MEDIA_ROOT)
        fixed = skipped = missing = unknown = 0

        qs = Product.objects.exclude(image="").exclude(image__isnull=True)
        for product in qs:
            name = product.image.name  # e.g. "products/rings-1"
            if Path(name).suffix.lower() in KNOWN_EXTS:
                skipped += 1
                continue

            src = media_root / name
            if not src.is_file():
                self.stderr.write(f"  MISSING  id={product.pk}  {name}")
                missing += 1
                continue

            ext = detect_extension(src)
            if not ext:
                self.stderr.write(f"  UNKNOWN  id={product.pk}  {name} (not a known image — left as-is)")
                unknown += 1
                continue

            new_name = _unique_target(media_root, name, ext)
            self.stdout.write(f"  {'FIX ' if apply else 'PLAN'}    id={product.pk}  {name} -> {new_name}")

            if apply:
                (media_root / name).rename(media_root / new_name)
                product.image.name = new_name
                product.save(update_fields=["image"])
            fixed += 1

        verb = "Repaired" if apply else "Would repair"
        self.stdout.write(
            self.style.SUCCESS(
                f"\n{verb} {fixed} | already-ok {skipped} | missing-file {missing} | "
                f"unknown-type {unknown}"
                + ("" if apply else "  (dry-run — re-run with --apply to write changes)")
            )
        )
