"""
Gold price integration for the gold_engine service.

Fetches the latest 18k gold price (``data.price18``) from the configured gold
price API, validates the response, and recalculates every active product's
price using ``Product.update_price``. Includes fallback handling so the shop
keeps working with the last known-good price when the API is unavailable.

Expected API response shape::

    {
      "code": 0,
      "message": "عملیات با موفقیت انجام شد.",
      "data": {"price18": 175790, "date": "2026-06-13T13:35:30"}
    }
"""
import logging
from decimal import Decimal

import requests
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.conf import settings
from django.core.cache import cache

logger = logging.getLogger("goldshop")

# Fallback URL if GOLD_API_URL isn't set in settings/.env
DEFAULT_API_URL = "https://milli.gold/api/v1/public/milli-price/external"

# Django cache key holding the last known-good price18 (fast fallback layer).
CACHE_KEY = "gold_engine:last_price18"
# Keep the cached fallback around for a day; the DB history is the durable layer.
CACHE_TTL = 60 * 60 * 24

WS_GROUP = "gold_price"


class GoldPriceError(Exception):
    """Raised when a valid price18 cannot be obtained from the API."""


def _api_url() -> str:
    return getattr(settings, "GOLD_API_URL", DEFAULT_API_URL)


def fetch_price18(timeout: int = 15) -> int:
    """
    Fetch and parse the latest 18k gold price from the API.

    Returns ``price18`` as a positive integer (price per gram of 18k gold).
    Raises :class:`GoldPriceError` for any of:
      * the HTTP request failing (network error / non-2xx status),
      * an invalid / non-JSON body,
      * a non-zero ``code`` in the response,
      * missing ``data`` or ``data.price18``,
      * a ``price18`` that isn't a positive number.
    """
    url = _api_url()

    # --- 1. Network / HTTP errors --------------------------------------------
    try:
        response = requests.get(url, timeout=timeout)
        response.raise_for_status()
    except requests.RequestException as exc:
        raise GoldPriceError(f"درخواست به API قیمت طلا ناموفق بود: {exc}") from exc

    # --- 2. JSON parsing ------------------------------------------------------
    try:
        payload = response.json()
    except ValueError as exc:
        raise GoldPriceError(f"پاسخ API یک JSON معتبر نبود: {exc}") from exc

    if not isinstance(payload, dict):
        raise GoldPriceError(f"ساختار پاسخ API نامعتبر است: {payload!r}")

    # --- 3. Non-zero code -----------------------------------------------------
    code = payload.get("code")
    if code != 0:
        message = payload.get("message", "")
        raise GoldPriceError(f"کد پاسخ API صفر نیست (code={code}): {message}")

    # --- 4. Missing data / price18 -------------------------------------------
    data = payload.get("data")
    if not isinstance(data, dict):
        raise GoldPriceError(f"کلید 'data' در پاسخ API وجود ندارد: {payload!r}")

    price18 = data.get("price18")
    if price18 is None:
        raise GoldPriceError(f"کلید 'data.price18' در پاسخ API وجود ندارد: {payload!r}")

    # --- 5. Value validation --------------------------------------------------
    try:
        price18 = int(round(float(price18)))
    except (TypeError, ValueError) as exc:
        raise GoldPriceError(f"مقدار price18 عددی نیست: {price18!r}") from exc

    if price18 <= 0:
        raise GoldPriceError(f"مقدار price18 باید مثبت باشد، دریافت شد: {price18}")

    return price18


def cache_price18(price18: int) -> None:
    """Store the last known-good price18 in the fast cache layer."""
    cache.set(CACHE_KEY, int(price18), CACHE_TTL)


def get_cached_price18():
    """
    Return the last known-good price18 for fallback, or ``None`` if there is
    none. Checks the cache first, then the most recent persisted ``GoldPrice``.
    """
    cached = cache.get(CACHE_KEY)
    if cached:
        return int(cached)

    from .models import GoldPrice

    last = GoldPrice.objects.order_by("-fetched_at").first()
    return int(last.price) if last else None


def price18_per_gram(price18: int) -> Decimal:
    """
    Convert the raw API ``price18`` to a per-gram price in the shop's display
    currency, applying the configured ``GOLD_PRICE_PER_GRAM_FACTOR``.

    This is the ONE place a scaling factor is applied — explicit, logged, and
    configurable — because milli.gold's ``price18`` is not a per-gram figure in
    the shop's currency. The factor defaults to 1 (no conversion); set it in
    settings/.env to match your unit (e.g. 100 if price18 is Rial-per-milligram
    and the shop displays Toman).
    """
    factor = Decimal(str(getattr(settings, "GOLD_PRICE_PER_GRAM_FACTOR", 1)))
    per_gram = Decimal(str(price18)) * factor
    logger.info(
        "[pricing] raw price18=%s × factor=%s -> price_per_gram=%s",
        f"{price18:,}", factor, f"{per_gram:,}",
    )
    return per_gram


def refresh_product_prices(price18: int) -> int:
    """Recalculate every active product's price using ``price18``. Returns count."""
    from products.models import Product

    per_gram = price18_per_gram(price18)
    updated = 0
    for product in Product.objects.filter(is_active=True):
        product.update_price(per_gram)
        updated += 1
    return updated


def broadcast_price(price18: int) -> None:
    """Push the new price to connected WebSocket clients (best-effort)."""
    try:
        channel_layer = get_channel_layer()
        if channel_layer is None:
            return
        async_to_sync(channel_layer.group_send)(
            WS_GROUP,
            {"type": "price_update", "price": int(price18)},
        )
    except Exception as exc:  # broadcasting must never break a price update
        logger.warning(f"ارسال قیمت به WebSocket ناموفق بود: {exc}")


def run_price_update(allow_fallback: bool = True) -> dict:
    """
    Full price-refresh cycle:

      1. Fetch & parse the latest ``price18`` from the API.
      2. On failure, fall back to the last known-good price (cache → DB).
      3. Persist fresh API values to the ``GoldPrice`` history.
      4. Recalculate all active product prices with that ``price18``.
      5. Broadcast the price to WebSocket clients.

    Returns a summary dict ``{price18, source, products_updated}``.
    Raises :class:`GoldPriceError` only when there is no live price *and* no
    fallback available, so the caller can decide whether to retry.
    """
    from .models import GoldPrice

    source = "api"
    try:
        price18 = fetch_price18()
        cache_price18(price18)
    except GoldPriceError as exc:
        logger.error(f"دریافت قیمت زنده طلا ناموفق بود: {exc}")
        if not allow_fallback:
            raise
        price18 = get_cached_price18()
        if price18 is None:
            raise GoldPriceError(
                "قیمت زنده در دسترس نیست و هیچ قیمت ذخیره‌شده‌ای برای fallback وجود ندارد."
            ) from exc
        source = "fallback"
        logger.warning(f"استفاده از آخرین قیمت معتبر (fallback): {price18:,} ریال")

    # Only persist history for genuinely fresh API readings.
    if source == "api":
        GoldPrice.objects.create(price=price18)

    products_updated = refresh_product_prices(price18)
    broadcast_price(price18)

    logger.info(
        f"قیمت طلا ({source}) = {price18:,} ریال — {products_updated} محصول آپدیت شد"
    )
    return {"price18": price18, "source": source, "products_updated": products_updated}
