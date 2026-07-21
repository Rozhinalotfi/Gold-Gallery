import logging
from decimal import ROUND_HALF_UP, Decimal

from django.db import models

logger = logging.getLogger("goldshop")

# Category slugs that use per-size inventory (size selection + per-size stock).
# Every other category ignores size inventory entirely and uses Product.stock.
SIZE_REQUIRED_SLUGS = {"rings", "bracelets"}


class Category(models.Model):
    # `name` unique too (not just slug) so the admin can never create a visually
    # duplicate category; slug stays the stable, URL-safe identifier.
    name = models.CharField(max_length=100, unique=True, verbose_name="نام دسته‌بندی")
    slug = models.SlugField(unique=True)

    class Meta:
        verbose_name        = "دسته‌بندی"
        verbose_name_plural = "دسته‌بندی‌ها"
        ordering = ["name"]

    @property
    def requires_size(self) -> bool:
        """Whether products in this category use per-size inventory."""
        return self.slug in SIZE_REQUIRED_SLUGS

    def __str__(self):
        return self.name


class Product(models.Model):
    UNIT_CHOICES = [
        ("gram",    "گرم"),
        ("mithqal", "مثقال"),
    ]

    name          = models.CharField(max_length=200, verbose_name="نام محصول")
    # PROTECT: a category in use cannot be deleted, so products are never
    # orphaned (the admin must reassign/remove products first). Enforced at the
    # ORM level, independent of any API-layer check.
    category      = models.ForeignKey(Category, on_delete=models.PROTECT, null=True, related_name="products")
    description   = models.TextField(blank=True, verbose_name="توضیحات")
    weight        = models.DecimalField(max_digits=8, decimal_places=3, null=True, blank=True, verbose_name="وزن")
    unit          = models.CharField(max_length=10, choices=UNIT_CHOICES, default="gram", verbose_name="واحد")
    wage_percent  = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, verbose_name="اجرت ساخت (%)")
    profit_margin = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, verbose_name="سود (%)")
    base_price    = models.DecimalField(max_digits=15, decimal_places=0, default=0, verbose_name="قیمت پایه")
    final_price   = models.DecimalField(max_digits=15, decimal_places=0, default=0, verbose_name="قیمت نهایی")
    stock         = models.PositiveIntegerField(default=0, verbose_name="موجودی")
    # The product image — used EXACTLY AS UPLOADED everywhere (cards, category
    # tiles, detail, similar). It is NEVER background-removed or processed.
    # (Hero assets live in the dedicated, isolated HeroImage model.)
    image         = models.ImageField(upload_to="products/", verbose_name="تصویر")
    is_active     = models.BooleanField(default=True, verbose_name="فعال")
    created_at    = models.DateTimeField(auto_now_add=True)
    updated_at    = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = "محصول"
        verbose_name_plural = "محصولات"
        ordering = ["-created_at"]

    @property
    def requires_size(self) -> bool:
        """True for categories that manage stock per size (rings/bracelets)."""
        return bool(self.category and self.category.slug in SIZE_REQUIRED_SLUGS)

    @property
    def total_size_stock(self) -> int:
        """Sum of per-size stock — the effective stock for a sized product."""
        return sum(s.stock_quantity for s in self.size_inventory.all())

    def update_price(self, price_per_gram) -> None:
        """
        Recalculate this product's price from the latest per-gram 18k gold price.

        Formula — strictly proportional, percentages ADDITIVE (never compounded),
        weight used AS-IS with no unit normalization or hidden scaling:

            baseGoldValue = weight * price_per_gram
            wageAmount    = baseGoldValue * wagePercent / 100     (0 if null)
            profitAmount  = baseGoldValue * profitPercent / 100   (0 if null)
            finalPrice    = baseGoldValue + wageAmount + profitAmount

        All inputs are optional: missing weight/wage/profit are treated as 0, so
        raw-gold products (wage = 0, profit = 0) price at pure gold value.

        NOTE: `price_per_gram` must already be expressed per gram. The caller
        (gold_engine.services) is responsible for normalizing the raw API
        `price18` to a per-gram value; this method must NOT scale it again.
        """
        price  = Decimal(str(price_per_gram or 0))
        weight = self.weight or Decimal("0")              # used as-is, no conversion
        wage_pct   = self.wage_percent or Decimal("0")    # null -> 0
        profit_pct = self.profit_margin or Decimal("0")   # null -> 0

        base_gold_value = weight * price                  # weight * price18
        wage_amount     = base_gold_value * wage_pct / Decimal("100")
        profit_amount   = base_gold_value * profit_pct / Decimal("100")
        final_price     = base_gold_value + wage_amount + profit_amount

        cent = Decimal("1")
        self.base_price  = base_gold_value.quantize(cent, rounding=ROUND_HALF_UP)
        self.final_price = final_price.quantize(cent, rounding=ROUND_HALF_UP)

        # Requirement 6 — log every step of the calculation.
        logger.info(
            "[pricing] %-22s price_per_gram=%s weight=%s -> base=%s "
            "wage(%s%%)=%s profit(%s%%)=%s final=%s",
            self.name, f"{price:,}", weight,
            f"{self.base_price:,}",
            wage_pct, f"{wage_amount.quantize(cent):,}",
            profit_pct, f"{profit_amount.quantize(cent):,}",
            f"{self.final_price:,}",
        )
        self.save(update_fields=["base_price", "final_price", "updated_at"])

    def __str__(self):
        return self.name


class ProductSizeInventory(models.Model):
    """Per-size stock for a product (rings/bracelets).

    A product has one row per offered size — including "Free Size" — each with
    its own stock count. Categories that don't require a size simply have no
    rows here and fall back to ``Product.stock``.
    """

    product        = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="size_inventory",
    )
    size           = models.CharField(max_length=50, verbose_name="سایز")
    stock_quantity = models.PositiveIntegerField(default=0, verbose_name="موجودی")

    class Meta:
        verbose_name        = "موجودی سایز"
        verbose_name_plural = "موجودی سایزها"
        # One stock row per (product, size) — enables atomic per-size updates.
        unique_together = ("product", "size")
        ordering = ["product", "size"]

    def __str__(self):
        return f"{self.product.name} — {self.size}: {self.stock_quantity}"


class HeroImage(models.Model):
    """Dedicated, fully isolated Home-page hero asset.

    This model exists ONLY for the Home hero animation. It is never reused for
    products, categories, brand-story or any other section. Uploads here are the
    ONLY place background removal is applied (see adminpanel.serializers): the
    transparent result is stored in ``image`` and the raw upload kept in
    ``original_image`` as a backup.
    """

    image          = models.ImageField(upload_to="hero/", verbose_name="تصویر هیرو")
    original_image = models.ImageField(
        upload_to="hero/originals/", null=True, blank=True, verbose_name="نسخه اصلی",
    )
    title          = models.CharField(max_length=200, blank=True, verbose_name="عنوان")
    order          = models.PositiveIntegerField(default=0, verbose_name="ترتیب")
    is_active      = models.BooleanField(default=True, verbose_name="فعال")
    created_at     = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name        = "تصویر هیرو"
        verbose_name_plural = "تصاویر هیرو"
        ordering = ["order", "id"]  # animation sequence

    def __str__(self):
        return self.title or f"Hero #{self.pk}"
