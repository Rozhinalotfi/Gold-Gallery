from django.db import models
from orders.models import Order


class Transaction(models.Model):
    STATUS_CHOICES = [
        ("pending", "در انتظار"),
        ("success", "موفق"),
        ("failed",  "ناموفق"),
    ]

    order      = models.OneToOneField(Order, on_delete=models.PROTECT, related_name="transaction")
    amount     = models.DecimalField(max_digits=15, decimal_places=0, verbose_name="مبلغ")
    authority  = models.CharField(max_length=200, blank=True, verbose_name="کد authority زرین‌پال")
    ref_id     = models.CharField(max_length=100, blank=True, verbose_name="کد رهگیری")
    status     = models.CharField(max_length=10, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = "تراکنش"
        verbose_name_plural = "تراکنش‌ها"
        ordering = ["-created_at"]

    def __str__(self):
        return f"تراکنش #{self.pk} — {self.status} — {self.amount:,}"
