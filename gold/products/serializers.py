from PIL import Image
from rest_framework import serializers
from .models import Category, HeroImage, Product, ProductSizeInventory


class ProductImageValidator:
    MAX_SIZE_MB   = 2
    ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]

    @staticmethod
    def validate(image):
        if image.size > ProductImageValidator.MAX_SIZE_MB * 1024 * 1024:
            raise serializers.ValidationError("حجم تصویر نباید بیشتر از ۲ مگابایت باشد")
        if image.content_type not in ProductImageValidator.ALLOWED_TYPES:
            raise serializers.ValidationError("فرمت تصویر باید JPEG، PNG یا WebP باشد")
        # بررسی واقعی محتوای فایل
        try:
            img = Image.open(image)
            img.verify()
        except Exception:
            raise serializers.ValidationError("فایل تصویر معتبر نیست")
        image.seek(0)  # بعد از verify باید seek کرد
        return image


class CategorySerializer(serializers.ModelSerializer):
    requires_size = serializers.BooleanField(read_only=True)

    class Meta:
        model  = Category
        fields = ["id", "name", "slug", "requires_size"]


class ProductSizeInventorySerializer(serializers.ModelSerializer):
    class Meta:
        model  = ProductSizeInventory
        fields = ["size", "stock_quantity"]


class _SizeStockMixin(serializers.Serializer):
    """Shared size-inventory + effective-stock fields for product serializers."""

    size_inventory = ProductSizeInventorySerializer(many=True, read_only=True)
    stock          = serializers.SerializerMethodField()
    requires_size  = serializers.BooleanField(read_only=True)

    def get_stock(self, obj):
        # For sized products the real availability is the sum of per-size stock;
        # other products keep their flat stock field.
        return obj.total_size_stock if obj.requires_size else obj.stock


class ProductSerializer(_SizeStockMixin, serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    # Pricing inputs are all optional — raw-gold products may omit wage/profit.
    weight        = serializers.DecimalField(max_digits=8, decimal_places=3, required=False, allow_null=True)
    wage_percent  = serializers.DecimalField(max_digits=5, decimal_places=2, required=False, allow_null=True)
    profit_margin = serializers.DecimalField(max_digits=5, decimal_places=2, required=False, allow_null=True)

    class Meta:
        model  = Product
        fields = [
            "id", "name", "category", "description",
            "weight", "unit", "wage_percent", "profit_margin",
            "final_price", "stock", "size_inventory", "requires_size",
            "image", "is_active",
        ]
        read_only_fields = ["final_price"]  # فقط gold_engine آپدیت میکنه

    def validate_image(self, value):
        return ProductImageValidator.validate(value)


class ProductListSerializer(_SizeStockMixin, serializers.ModelSerializer):
    """سریالایزر سبک برای لیست محصولات"""
    category = CategorySerializer(read_only=True)

    class Meta:
        model  = Product
        fields = [
            "id", "name", "category", "description", "weight", "unit",
            "final_price", "stock", "size_inventory", "requires_size",
            "image", "is_active",
        ]


class HeroImageSerializer(serializers.ModelSerializer):
    """Public hero payload — image + ordering only. Read-only for the storefront."""

    class Meta:
        model  = HeroImage
        fields = ["id", "image", "title", "order"]
