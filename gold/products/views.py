from django.db.models import Q, Sum
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .cache import (
    get_cached_categories,
    set_cached_categories,
    get_cached_hero,
    set_cached_hero,
)
from .models import Category, HeroImage, Product
from .serializers import (
    CategorySerializer,
    HeroImageSerializer,
    ProductSerializer,
    ProductListSerializer,
)


class HeroImageListView(ListAPIView):
    """Public hero feed for the Home page ONLY — active images in display order.
    Cached and invalidated solely by HeroImage writes (products.signals)."""

    permission_classes = [AllowAny]
    serializer_class   = HeroImageSerializer

    def get_queryset(self):
        return HeroImage.objects.filter(is_active=True)

    def list(self, request, *args, **kwargs):
        data = get_cached_hero()
        if data is None:
            # Serialize without request → relative media URLs, so the cached
            # payload is host-independent (the frontend absolutizes them).
            data = HeroImageSerializer(self.get_queryset(), many=True).data
            set_cached_hero(data)
        return Response(data)


class CategoryListView(ListAPIView):
    """Public, dynamic category list — the single source the storefront reads
    from (hamburger menu, home carousel, collections nav, etc.). Cached and
    invalidated on any category write (see products.signals)."""

    permission_classes = [AllowAny]
    serializer_class   = CategorySerializer
    queryset           = Category.objects.all()

    def list(self, request, *args, **kwargs):
        data = get_cached_categories()
        if data is None:
            data = CategorySerializer(self.get_queryset(), many=True).data
            set_cached_categories(data)
        return Response(data)


class ProductListView(ListAPIView):
    permission_classes = [AllowAny]
    serializer_class   = ProductListSerializer

    def get_queryset(self):
        # A product is "available" if it has flat stock OR any in-stock size.
        # Sized products (rings/bracelets) keep stock=0 and rely on per-size
        # inventory, so the plain `stock__gt=0` filter would hide them.
        return (
            Product.objects.filter(is_active=True)
            .select_related("category")
            .prefetch_related("size_inventory")
            .annotate(_size_stock=Sum("size_inventory__stock_quantity"))
            .filter(Q(stock__gt=0) | Q(_size_stock__gt=0))
        )


class ProductDetailView(RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class   = ProductSerializer

    def get_queryset(self):
        return (
            Product.objects.filter(is_active=True)
            .select_related("category")
            .prefetch_related("size_inventory")
        )
