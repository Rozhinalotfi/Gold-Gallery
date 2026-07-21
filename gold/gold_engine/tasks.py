import logging

from celery import shared_task

from .services import GoldPriceError, run_price_update

logger = logging.getLogger("goldshop")


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def fetch_gold_price(self):
    """
    Periodic task: fetch the latest 18k gold price (``data.price18``) and
    recalculate all product prices.

    If the API fails, ``run_price_update`` transparently falls back to the last
    known-good price. We only retry when there is no price available at all
    (live failed *and* no fallback exists yet).
    """
    try:
        return run_price_update(allow_fallback=True)
    except GoldPriceError as exc:
        logger.error(f"بروزرسانی قیمت طلا ناموفق بود و fallback موجود نبود: {exc}")
        raise self.retry(exc=exc)
