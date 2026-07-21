from django.contrib import admin
from .models import GoldPrice


@admin.register(GoldPrice)
class GoldPriceAdmin(admin.ModelAdmin):
    list_display = ["price", "source", "fetched_at"]
    ordering     = ["-fetched_at"]
    readonly_fields = ["price", "source", "fetched_at"]
