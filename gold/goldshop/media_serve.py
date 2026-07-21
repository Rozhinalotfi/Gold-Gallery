"""Serve user-uploaded media with a correct ``Content-Type``.

Why this exists
---------------
Some product images were stored without a file extension (e.g.
``products/rings-1``). For those, ``mimetypes.guess_type`` returns ``None`` and
Django falls back to ``application/octet-stream``. Because the project sets
``SECURE_CONTENT_TYPE_NOSNIFF = True`` (sending ``X-Content-Type-Options:
nosniff``), browsers then refuse to render the bytes as an image — the file
downloads/breaks instead of displaying.

This view resolves the content type from the file's *magic bytes* whenever the
extension is missing or unknown, so both legacy (extension-less) and newly
uploaded files display correctly — without renaming files or touching the DB.

It also serves media when ``DEBUG=False``. ``django.conf.urls.static.static``
only adds a media route while ``DEBUG`` is ``True``, so without this, media 404s
in production. For high-traffic deployments, front this with nginx / a CDN /
object storage instead; for this project's scale, serving via Django is fine.
"""

import mimetypes
from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404
from django.utils.http import http_date

# (magic-byte prefix, content type) for the web image formats we accept on
# upload. Used only as a fallback when the filename has no usable extension.
_MAGIC = [
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"\x89PNG\r\n\x1a\n", "image/png"),
    (b"GIF87a", "image/gif"),
    (b"GIF89a", "image/gif"),
]


def _content_type(path: Path) -> str:
    ctype, _ = mimetypes.guess_type(str(path))
    if ctype:
        return ctype
    try:
        with path.open("rb") as fh:
            head = fh.read(12)
    except OSError:
        return "application/octet-stream"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "image/webp"
    for prefix, mime in _MAGIC:
        if head.startswith(prefix):
            return mime
    return "application/octet-stream"


def serve_media(request, path):
    media_root = Path(settings.MEDIA_ROOT).resolve()
    full_path = (media_root / path).resolve()

    # Prevent path traversal outside MEDIA_ROOT.
    if media_root != full_path and media_root not in full_path.parents:
        raise Http404("Media not found")
    if not full_path.is_file():
        raise Http404("Media not found")

    response = FileResponse(full_path.open("rb"), content_type=_content_type(full_path))
    response["Last-Modified"] = http_date(full_path.stat().st_mtime)
    return response
