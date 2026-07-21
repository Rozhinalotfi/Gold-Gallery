from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminCategoryViewSet,
    AdminHeroImageViewSet,
    AdminLoginView,
    AdminOrderViewSet,
    AdminProductViewSet,
    AdminSizeInventoryViewSet,
    admin_me,
    dashboard_stats,
)

router = DefaultRouter()
router.register(r"categories", AdminCategoryViewSet, basename="admin-category")
router.register(r"hero", AdminHeroImageViewSet, basename="admin-hero")
router.register(r"products", AdminProductViewSet, basename="admin-product")
router.register(r"orders", AdminOrderViewSet, basename="admin-order")
# Nested: /products/<id>/sizes/ — manage per-size stock for a product.
router.register(
    r"products/(?P<product_pk>\d+)/sizes",
    AdminSizeInventoryViewSet,
    basename="admin-product-sizes",
)

urlpatterns = [
    path("login/", AdminLoginView.as_view(), name="admin-login"),
    path("me/", admin_me, name="admin-me"),
    path("dashboard/", dashboard_stats, name="admin-dashboard"),
    path("", include(router.urls)),
]
