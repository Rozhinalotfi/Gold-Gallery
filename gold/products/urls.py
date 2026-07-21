from django.urls import path
from .views import CategoryListView, HeroImageListView, ProductListView, ProductDetailView

urlpatterns = [
    path("",            ProductListView.as_view(),   name="product-list"),
    # Public, dynamic category list (mounted at /api/products/categories/).
    path("categories/", CategoryListView.as_view(),  name="category-list"),
    # Public hero feed (Home page only) — /api/products/hero/.
    path("hero/",       HeroImageListView.as_view(), name="hero-list"),
    path("<int:pk>/",   ProductDetailView.as_view(), name="product-detail"),
]
