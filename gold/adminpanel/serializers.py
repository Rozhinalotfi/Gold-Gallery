"""Serializers for the custom admin panel.

These are deliberately separate from the storefront serializers: the admin needs
writable fields (category assignment, image upload, per-size stock) and richer
read payloads (audit fields, nested order items with size) that the public API
must not expose.
"""
import os
from io import BytesIO

from django.core.files.base import ContentFile
from rest_framework import serializers

from products.image_processing import process_to_transparent
from products.models import Category, HeroImage, Product, ProductSizeInventory
from orders.models import Order, OrderItem
from products.serializers import ProductImageValidator


# ─── Auth ──────────────────────────────────────────────────────────────────────
class AdminLoginSerializer(serializers.Serializer):
    phone    = serializers.CharField()
    password = serializers.CharField(write_only=True, style={"input_type": "password"})


class AdminUserSerializer(serializers.Serializer):
    id         = serializers.IntegerField(read_only=True)
    phone      = serializers.CharField(read_only=True)
    first_name = serializers.CharField(read_only=True)
    last_name  = serializers.CharField(read_only=True)
    role       = serializers.CharField(read_only=True)
    is_superadmin = serializers.BooleanField(read_only=True)


# ─── Categories ──────────────────────────────────────────────────────────────
class AdminCategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(source="products.count", read_only=True)
    requires_size = serializers.BooleanField(read_only=True)

    class Meta:
        model  = Category
        fields = ["id", "name", "slug", "product_count", "requires_size"]


# ─── Size inventory ────────────────────────────────────────────────────────────
class AdminSizeInventorySerializer(serializers.ModelSerializer):
    class Meta:
        model  = ProductSizeInventory
        fields = ["id", "size", "stock_quantity"]

    def validate_size(self, value):
        value = (value or "").strip()
        if not value:
            raise serializers.ValidationError("سایز نمی‌تواند خالی باشد")
        return value

    def validate(self, attrs):
        # Enforce the (product, size) uniqueness with a friendly message rather
        # than a raw IntegrityError. `product` is injected by the viewset.
        product = self.context.get("product")
        size = attrs.get("size", getattr(self.instance, "size", None))
        if product and size:
            qs = ProductSizeInventory.objects.filter(product=product, size=size)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError("این سایز برای محصول قبلاً ثبت شده است")
        return attrs


# ─── Products ────────────────────────────────────────────────────────────────
class AdminProductSerializer(serializers.ModelSerializer):
    # Read: nested category + computed availability + size rows.
    category       = AdminCategorySerializer(read_only=True)
    category_id    = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), source="category", write_only=True,
    )
    size_inventory = AdminSizeInventorySerializer(many=True, read_only=True)
    requires_size  = serializers.BooleanField(read_only=True)
    total_stock    = serializers.SerializerMethodField()
    image_url      = serializers.SerializerMethodField()

    class Meta:
        model  = Product
        fields = [
            "id", "name", "category", "category_id", "description",
            "weight", "unit", "wage_percent", "profit_margin",
            "base_price", "final_price", "stock", "total_stock",
            "requires_size", "size_inventory", "image", "image_url",
            "is_active", "created_at", "updated_at",
        ]
        # Price is derived from the live gold price, never set directly.
        read_only_fields = ["base_price", "final_price", "created_at", "updated_at"]
        extra_kwargs = {"image": {"write_only": True, "required": False}}

    def get_total_stock(self, obj):
        return obj.total_size_stock if obj.requires_size else obj.stock

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.image.url) if request else obj.image.url

    def validate_image(self, value):
        # Product image is used as-is everywhere — validate only, NEVER process.
        if value:
            return ProductImageValidator.validate(value)
        return value

    def validate(self, attrs):
        # Prevent duplicate products: same name within the same category.
        name = attrs.get("name", getattr(self.instance, "name", None))
        category = attrs.get("category", getattr(self.instance, "category", None))
        if name and category:
            qs = Product.objects.filter(name=name, category=category)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    {"name": "محصولی با همین نام در این دسته‌بندی وجود دارد"},
                )
        return attrs


# ─── Hero images (dedicated, isolated) ─────────────────────────────────────────
class AdminHeroImageSerializer(serializers.ModelSerializer):
    """Admin CRUD for the Home hero. Background removal is applied HERE and
    nowhere else: a non-transparent upload is auto-cut-out (transparent PNG)
    and the raw upload is preserved in `original_image`."""

    image     = serializers.ImageField(required=False)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model  = HeroImage
        fields = ["id", "image", "image_url", "title", "order", "is_active", "created_at"]
        read_only_fields = ["created_at"]
        extra_kwargs = {"image": {"write_only": True}}

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.image.url) if request else obj.image.url

    def validate_image(self, value):
        if value:
            return ProductImageValidator.validate(value)
        return value

    def _process_upload(self, validated_data):
        upload = validated_data.get("image")
        if not upload:
            return
        raw = upload.read()
        upload.seek(0)
        base = os.path.splitext(os.path.basename(getattr(upload, "name", "hero")))[0]
        ext = os.path.splitext(upload.name)[1] or ".jpg"
        # Keep a backup of the raw upload regardless.
        validated_data["original_image"] = ContentFile(raw, name=f"{base}{ext}")
        processed = process_to_transparent(BytesIO(raw))
        if processed is not None:
            validated_data["image"] = ContentFile(processed.getvalue(), name=f"{base}-hero.png")
        # else: already transparent / not removable → serve the upload as-is.

    def create(self, validated_data):
        self._process_upload(validated_data)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        self._process_upload(validated_data)
        return super().update(instance, validated_data)


# ─── Orders ──────────────────────────────────────────────────────────────────
class AdminOrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_id   = serializers.IntegerField(source="product.id", read_only=True)
    subtotal     = serializers.IntegerField(read_only=True)

    class Meta:
        model  = OrderItem
        fields = ["id", "product_id", "product_name", "size", "quantity", "price_at_buy", "subtotal"]


class AdminOrderListSerializer(serializers.ModelSerializer):
    customer    = serializers.SerializerMethodField()
    item_count  = serializers.SerializerMethodField()
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model  = Order
        fields = ["id", "customer", "status", "status_label", "total_price", "item_count", "created_at"]

    def get_customer(self, obj):
        return {"name": f"{obj.user.first_name} {obj.user.last_name}".strip(), "phone": obj.user.phone}

    def get_item_count(self, obj):
        return obj.items.count()


class AdminOrderDetailSerializer(serializers.ModelSerializer):
    items        = AdminOrderItemSerializer(many=True, read_only=True)
    customer     = serializers.SerializerMethodField()
    address      = serializers.SerializerMethodField()
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model  = Order
        fields = [
            "id", "customer", "address", "status", "status_label",
            "total_price", "note", "items", "created_at", "updated_at",
        ]
        # Only the status is mutable from the admin; everything else is a record.
        read_only_fields = [
            "customer", "address", "total_price", "note", "items", "created_at", "updated_at",
        ]

    def get_customer(self, obj):
        return {"name": f"{obj.user.first_name} {obj.user.last_name}".strip(), "phone": obj.user.phone}

    def get_address(self, obj):
        a = obj.address
        return {"city": a.city, "province": a.province, "detail": a.detail, "postal_code": a.postal_code}

    def validate_status(self, value):
        valid = {c[0] for c in Order.STATUS_CHOICES}
        if value not in valid:
            raise serializers.ValidationError("وضعیت نامعتبر است")
        return value
