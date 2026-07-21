from django.db import models


class GoldPrice(models.Model):
    price      = models.BigIntegerField(verbose_name="قیمت هر گرم طلا (ریال)")
    source     = models.CharField(max_length=100, default="milli.gold")
    fetched_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name        = "قیمت طلا"
        verbose_name_plural = "تاریخچه قیمت طلا"
        ordering = ["-fetched_at"]

    def __str__(self):
        return f"{self.price:,} ریال — {self.fetched_at}"
