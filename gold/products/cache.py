"""Targeted cache keys + invalidation for public product/category data.

We cache only the small, frequently-read, rarely-changed category list and
invalidate exactly that key on category writes — never a full cache flush.
"""
from django.core.cache import cache

CATEGORY_CACHE_KEY = "public:categories"
CATEGORY_CACHE_TTL = 60 * 60  # 1h safety net; writes invalidate immediately

# Dedicated, separate key for the Home hero — invalidated ONLY by HeroImage
# writes, never together with the category (or any other) cache.
HERO_CACHE_KEY = "public:hero-images"
HERO_CACHE_TTL = 60 * 60


def get_cached_categories():
    return cache.get(CATEGORY_CACHE_KEY)


def set_cached_categories(data):
    cache.set(CATEGORY_CACHE_KEY, data, CATEGORY_CACHE_TTL)


def invalidate_category_cache():
    """Drop only the category cache key (used by signals on any category write)."""
    cache.delete(CATEGORY_CACHE_KEY)


def get_cached_hero():
    return cache.get(HERO_CACHE_KEY)


def set_cached_hero(data):
    cache.set(HERO_CACHE_KEY, data, HERO_CACHE_TTL)


def invalidate_hero_cache():
    """Drop only the hero cache key (used by signals on any HeroImage write)."""
    cache.delete(HERO_CACHE_KEY)
