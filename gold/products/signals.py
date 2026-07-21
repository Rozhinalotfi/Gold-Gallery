"""Keep storage and cache in sync with product / category / hero writes.

- Deleting a product removes its image file (unless something else references
  the same file) — no orphaned media accumulates.
- Replacing a product's image deletes the previous file (if now unused).
- Category writes invalidate ONLY the category cache.
- HeroImage writes invalidate ONLY the hero cache, and hero file cleanup is
  isolated: a file shared with a product (or another hero row) is never deleted
  — only the HeroImage reference goes away.
"""
import logging

from django.db.models import Q
from django.db.models.signals import post_delete, post_save, pre_save
from django.dispatch import receiver

from .cache import invalidate_category_cache, invalidate_hero_cache
from .models import Category, HeroImage, Product

logger = logging.getLogger("goldshop")


def _file_referenced(name: str, *, exclude_product=None, exclude_hero=None) -> bool:
    """True if any Product OR HeroImage still references this stored file name.

    This is what guarantees data isolation (req 7): a file used elsewhere is
    reported as in-use, so the caller keeps it on disk and only drops the row.
    """
    if not name:
        return True
    products = Product.objects.filter(image=name)
    if exclude_product is not None:
        products = products.exclude(pk=exclude_product)
    heroes = HeroImage.objects.filter(Q(image=name) | Q(original_image=name))
    if exclude_hero is not None:
        heroes = heroes.exclude(pk=exclude_hero)
    return products.exists() or heroes.exists()


def _safe_delete(name: str, **refs):
    if not name or _file_referenced(name, **refs):
        return
    try:
        Product._meta.get_field("image").storage.delete(name)
        logger.info("[media] deleted unused file %s", name)
    except Exception as exc:
        logger.warning("[media] could not delete %s: %s", name, exc)


# ─── Products ──────────────────────────────────────────────────────────────────
@receiver(post_delete, sender=Product)
def product_deleted(sender, instance, **kwargs):
    if instance.image:
        _safe_delete(instance.image.name)


@receiver(pre_save, sender=Product)
def product_image_replaced(sender, instance, **kwargs):
    if not instance.pk:
        return
    old = Product.objects.filter(pk=instance.pk).first()
    if not old:
        return
    new_name = instance.image.name if instance.image else None
    if old.image and old.image.name != new_name:
        _safe_delete(old.image.name, exclude_product=instance.pk)


# ─── Categories ────────────────────────────────────────────────────────────────
@receiver(post_save, sender=Category)
@receiver(post_delete, sender=Category)
def category_changed(sender, **kwargs):
    invalidate_category_cache()


# ─── Hero images (isolated) ────────────────────────────────────────────────────
@receiver(post_save, sender=HeroImage)
@receiver(post_delete, sender=HeroImage)
def hero_changed(sender, **kwargs):
    invalidate_hero_cache()


@receiver(post_delete, sender=HeroImage)
def hero_deleted(sender, instance, **kwargs):
    # Remove files only if NOT used by a product or another hero row.
    for f in (instance.image, instance.original_image):
        if f:
            _safe_delete(f.name, exclude_hero=instance.pk)


@receiver(pre_save, sender=HeroImage)
def hero_image_replaced(sender, instance, **kwargs):
    if not instance.pk:
        return
    old = HeroImage.objects.filter(pk=instance.pk).first()
    if not old:
        return
    pairs = [(old.image, instance.image), (old.original_image, instance.original_image)]
    for old_f, new_f in pairs:
        new_name = new_f.name if new_f else None
        if old_f and old_f.name != new_name:
            _safe_delete(old_f.name, exclude_hero=instance.pk)
