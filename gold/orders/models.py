from django.db import models
from accounts.models import User, Address
from products.models import Product


class Order(models.Model):
    STATUS_CHOICES = [
        ("pending",    "در انتظار پرداخت"),
        ("paid",       "پرداخت شده"),
        ("processing",    "در حال اماده سازی"),
        ("shipped",    "ارسال شده"),
        ("completed",  "تکمیل شده"),
        ("cancelled",  "لغو شده"),
    ]

    user        = models.ForeignKey(User, on_delete=models.PROTECT, related_name="orders")
    address     = models.ForeignKey(Address, on_delete=models.PROTECT)
    status      = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    total_price = models.DecimalField(max_digits=15, decimal_places=0, verbose_name="مبلغ کل")
    note        = models.TextField(blank=True, verbose_name="توضیحات سفارش")
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = "سفارش"
        verbose_name_plural = "سفارش‌ها"
        ordering = ["-created_at"]

    def __str__(self):
        return f"سفارش #{self.pk} — {self.user}"


class OrderItem(models.Model):
    order        = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product      = models.ForeignKey(Product, on_delete=models.PROTECT)
    quantity     = models.PositiveIntegerField(default=1)
    # Chosen size for sized products (rings/bracelets); blank for non-variant
    # products. Drives per-size stock deduction at payment confirmation.
    size         = models.CharField(max_length=50, blank=True, default="", verbose_name="سایز")
    price_at_buy = models.DecimalField(max_digits=15, decimal_places=0, verbose_name="قیمت لحظه خرید")

    class Meta:
        verbose_name        = "آیتم سفارش"
        verbose_name_plural = "آیتم‌های سفارش"

    @property
    def subtotal(self):
        return self.quantity * self.price_at_buy

    def __str__(self):
        return f"{self.product.name} × {self.quantity}"
