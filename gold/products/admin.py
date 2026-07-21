from django import forms
from django.contrib import admin
from .models import Category, Product, ProductSizeInventory


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display  = ["name", "slug"]
    search_fields = ["name", "slug"]  # enables the autocomplete picker below
    prepopulated_fields = {"slug": ("name",)}


class ProductAdminForm(forms.ModelForm):
    """Admin form for products.

    The model keeps `category` nullable (so deleting a category SET_NULLs its
    products instead of deleting them), but creating/editing a product through
    the admin must always pick a category — enforced here at the form level.
    """

    class Meta:
        model  = Product
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["category"].required = True
        self.fields["category"].empty_label = "— یک دسته‌بندی انتخاب کنید —"


class ProductSizeInventoryInline(admin.TabularInline):
    """Table-like editor for per-size stock — add/remove sizes and edit each
    quantity inline on the product page. Relevant only for rings/bracelets;
    leave it empty for other categories (they use the single ``stock`` field)."""

    model = ProductSizeInventory
    extra = 1
    min_num = 0
    verbose_name = "موجودی سایز"
    verbose_name_plural = "موجودی سایزها (فقط انگشتر و دستبند)"


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    form          = ProductAdminForm
    inlines       = [ProductSizeInventoryInline]
    list_display  = ["name", "category", "weight", "unit", "final_price", "stock_display", "is_active"]
    list_filter   = ["is_active", "category", "unit"]
    search_fields = ["name"]
    autocomplete_fields = ["category"]  # searchable category select
    readonly_fields = ["final_price", "base_price", "updated_at"]

    @admin.display(description="موجودی")
    def stock_display(self, obj):
        """Show summed per-size stock for sized products, else the flat stock."""
        if obj.requires_size:
            return obj.total_size_stock
        return obj.stock

    def save_model(self, request, obj, form, change):
        """Recalculate price immediately from the latest cached gold price so a
        newly added/edited product doesn't show a stale price until the next
        scheduled fetch."""
        super().save_model(request, obj, form, change)
        from gold_engine.services import get_cached_price18, price18_per_gram

        price18 = get_cached_price18()
        if price18 and obj.is_active:
            obj.update_price(price18_per_gram(price18))
