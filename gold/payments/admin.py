from django.contrib import admin
from .models import Transaction


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display  = ["id", "order", "amount", "status", "ref_id", "created_at"]
    list_filter   = ["status"]
    search_fields = ["order__id", "ref_id", "authority"]
    readonly_fields = ["order", "amount", "authority", "ref_id", "status", "created_at"]
