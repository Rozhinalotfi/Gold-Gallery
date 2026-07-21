from django.db import transaction
from rest_framework import serializers
from .models import Order, OrderItem
from .services import InsufficientStock, check_item_availability
from products.models import Product
from accounts.models import Address


class OrderItemCreateSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    quantity   = serializers.IntegerField(min_value=1)
    size       = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_product_id(self, value):
        try:
            Product.objects.get(pk=value, is_active=True)
        except Product.DoesNotExist:
            raise serializers.ValidationError("محصول یافت نشد")
        return value


class OrderCreateSerializer(serializers.Serializer):
    address_id = serializers.IntegerField()
    items      = OrderItemCreateSerializer(many=True, min_length=1)
    note       = serializers.CharField(required=False, allow_blank=True)

    def validate_address_id(self, value):
        user = self.context["request"].user
        if not Address.objects.filter(pk=value, user=user).exists():
            raise serializers.ValidationError("آدرس یافت نشد")
        return value

    @transaction.atomic
    def create(self, validated_data):
        user    = self.context["request"].user
        address = Address.objects.get(pk=validated_data["address_id"])
        items   = validated_data["items"]

        total = 0
        item_objects = []
        for item_data in items:
            product  = Product.objects.select_related("category").get(pk=item_data["product_id"])
            quantity = item_data["quantity"]
            size     = (item_data.get("size") or "").strip()

            # Validate availability up front (size-aware) — but do NOT deduct
            # here. Stock is only deducted on successful payment so it isn't
            # held by abandoned/unpaid orders.
            try:
                check_item_availability(product, size, quantity)
            except InsufficientStock as exc:
                raise serializers.ValidationError(str(exc))

            price  = product.final_price
            total += price * quantity
            item_objects.append((product, quantity, size, price))

        order = Order.objects.create(
            user=user,
            address=address,
            total_price=total,
            note=validated_data.get("note", ""),
        )

        OrderItem.objects.bulk_create([
            OrderItem(
                order=order,
                product=product,
                quantity=quantity,
                size=size,
                price_at_buy=price,
            )
            for product, quantity, size, price in item_objects
        ])

        return order


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    subtotal     = serializers.IntegerField(read_only=True)

    class Meta:
        model  = OrderItem
        fields = ["id", "product_name", "size", "quantity", "price_at_buy", "subtotal"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model  = Order
        fields = ["id", "address", "status", "total_price", "note", "items", "created_at"]
        read_only_fields = ["status", "total_price", "created_at"]
