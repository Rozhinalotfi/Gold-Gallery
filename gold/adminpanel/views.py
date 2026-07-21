"""Admin-panel API.

All endpoints require an authenticated staff user with an admin/superadmin role
(``IsAdminPanelUser``); destructive deletes additionally require superadmin
(``IsSuperAdmin``). Auth reuses the project's existing SimpleJWT setup.
"""
import re

from django.contrib.auth import authenticate
from django.db.models import Count, Q, Sum
from rest_framework import status, viewsets
from rest_framework.decorators import api_view, permission_classes as perm_decorator
from rest_framework.generics import get_object_or_404
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import User
from accounts.permissions import IsAdminPanelUser, IsSuperAdmin
from accounts.services import log_action
from gold_engine.services import get_cached_price18, price18_per_gram
from orders.models import Order
from products.models import Category, HeroImage, Product, ProductSizeInventory
from .serializers import (
    AdminCategorySerializer,
    AdminHeroImageSerializer,
    AdminLoginSerializer,
    AdminOrderDetailSerializer,
    AdminOrderListSerializer,
    AdminProductSerializer,
    AdminSizeInventorySerializer,
    AdminUserSerializer,
)


# ─── Auth ──────────────────────────────────────────────────────────────────────
def normalize_phone(raw: str) -> str:
    """Coerce any Iranian mobile format to the stored ``09XXXXXXXXX`` form.

    The frontend normalizes to E.164 (``+98…``) before sending, but users are
    stored as ``09…`` — so we accept ``+98``/``0098``/``98``/``09`` and land on
    the stored format before authenticating."""
    p = re.sub(r"[^\d+]", "", (raw or "").strip())
    if p.startswith("+98"):
        p = "0" + p[3:]
    elif p.startswith("0098"):
        p = "0" + p[4:]
    elif p.startswith("98") and len(p) == 12:
        p = "0" + p[2:]
    return p


class AdminLoginView(APIView):
    """Phone + password login restricted to admin/superadmin staff users."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = AdminLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        phone    = normalize_phone(serializer.validated_data["phone"])
        password = serializer.validated_data["password"]

        user = authenticate(request, username=phone, password=password)
        if not user:
            log_action(request, "login_failed", extra={"phone": phone, "scope": "admin"})
            return Response({"detail": "شماره موبایل یا رمز عبور اشتباه است"},
                            status=status.HTTP_401_UNAUTHORIZED)
        if not user.is_admin:
            # Valid credentials but not an admin — do not leak which check failed.
            log_action(request, "login_failed", extra={"phone": phone, "scope": "admin"})
            return Response({"detail": "دسترسی به پنل مدیریت مجاز نیست"},
                            status=status.HTTP_403_FORBIDDEN)

        log_action(request, "login", user=user, extra={"scope": "admin"})
        refresh = RefreshToken.for_user(user)
        return Response({
            "access":  str(refresh.access_token),
            "refresh": str(refresh),
            "user":    AdminUserSerializer(user).data,
        })


@api_view(["GET"])
@perm_decorator([IsAuthenticated, IsAdminPanelUser])
def admin_me(request):
    """Current admin profile — used by the frontend to validate a stored token."""
    return Response(AdminUserSerializer(request.user).data)


# ─── Dashboard ─────────────────────────────────────────────────────────────────
@api_view(["GET"])
@perm_decorator([IsAuthenticated, IsAdminPanelUser])
def dashboard_stats(request):
    """High-level counts for the dashboard landing page."""
    orders = Order.objects.all()
    paid_statuses = ["paid", "processing", "shipped", "completed"]
    revenue = orders.filter(status__in=paid_statuses).aggregate(s=Sum("total_price"))["s"] or 0

    status_counts = {row["status"]: row["c"]
                     for row in orders.values("status").annotate(c=Count("id"))}

    # Low stock: non-variant products with low flat stock, plus sized products
    # whose summed per-size stock is low.
    low_stock = (
        Product.objects.filter(is_active=True)
        .annotate(_size_stock=Sum("size_inventory__stock_quantity"))
        .filter(Q(_size_stock__lte=2) | (Q(_size_stock__isnull=True) & Q(stock__lte=2)))
        .count()
    )

    return Response({
        "products":     Product.objects.count(),
        "active_products": Product.objects.filter(is_active=True).count(),
        "categories":   Category.objects.count(),
        "orders":       orders.count(),
        "orders_by_status": status_counts,
        "revenue":      revenue,
        "low_stock":    low_stock,
        "recent_orders": AdminOrderListSerializer(
            orders.select_related("user").prefetch_related("items")[:5], many=True,
        ).data,
    })


# ─── Shared base ─────────────────────────────────────────────────────────────
class AdminViewSet(viewsets.ModelViewSet):
    """Base: admin-gated reads/writes; deletes require superadmin."""

    permission_classes = [IsAuthenticated, IsAdminPanelUser]

    def get_permissions(self):
        if self.action == "destroy":
            return [IsAuthenticated(), IsSuperAdmin()]
        return super().get_permissions()


# ─── Categories ──────────────────────────────────────────────────────────────
class AdminCategoryViewSet(AdminViewSet):
    queryset         = Category.objects.annotate(_pc=Count("products")).order_by("name")
    serializer_class = AdminCategorySerializer

    def destroy(self, request, *args, **kwargs):
        # Product.category is PROTECT, so deleting a category that still has
        # products raises ProtectedError — surface it as a clean 400 instead of
        # a 500, telling the admin to reassign/remove products first.
        category = self.get_object()
        if category.products.exists():
            return Response(
                {"detail": "این دسته دارای محصول است؛ ابتدا محصولات را به دسته دیگری منتقل یا حذف کنید."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)


# ─── Hero images (dedicated, isolated section) ─────────────────────────────────
class AdminHeroImageViewSet(AdminViewSet):
    """Full CRUD for the Home hero. Ordering via the `order` field; activate /
    deactivate via `is_active`. Image processing + file cleanup live in the
    HeroImage serializer/signals — completely separate from products."""

    queryset         = HeroImage.objects.all()
    serializer_class = AdminHeroImageSerializer
    parser_classes   = [MultiPartParser, FormParser, JSONParser]


# ─── Products ────────────────────────────────────────────────────────────────
class AdminProductViewSet(AdminViewSet):
    serializer_class = AdminProductSerializer
    parser_classes   = [MultiPartParser, FormParser, JSONParser]  # image upload

    def get_queryset(self):
        qs = (Product.objects.select_related("category")
              .prefetch_related("size_inventory").order_by("-created_at"))
        category = self.request.query_params.get("category")
        search   = self.request.query_params.get("search")
        active   = self.request.query_params.get("is_active")
        if category:
            qs = qs.filter(category__slug=category)
        if search:
            qs = qs.filter(name__icontains=search)
        if active in ("true", "false"):
            qs = qs.filter(is_active=(active == "true"))
        return qs

    def _recalc_price(self, product):
        """Mirror the Django-admin behaviour: refresh price from cached gold
        price so a newly saved product never shows a stale value."""
        price18 = get_cached_price18()
        if price18 and product.is_active:
            product.update_price(price18_per_gram(price18))

    def perform_create(self, serializer):
        product = serializer.save()
        self._recalc_price(product)

    def perform_update(self, serializer):
        product = serializer.save()
        self._recalc_price(product)


# ─── Size inventory (nested under a product) ───────────────────────────────────
class AdminSizeInventoryViewSet(AdminViewSet):
    serializer_class = AdminSizeInventorySerializer

    def _product(self):
        return get_object_or_404(Product, pk=self.kwargs["product_pk"])

    def get_queryset(self):
        return ProductSizeInventory.objects.filter(product_id=self.kwargs["product_pk"]).order_by("size")

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["product"] = self._product()
        return ctx

    def perform_create(self, serializer):
        serializer.save(product=self._product())


# ─── Orders ──────────────────────────────────────────────────────────────────
class AdminOrderViewSet(viewsets.ModelViewSet):
    """List/inspect orders and update their status. No create/delete from admin."""

    permission_classes = [IsAuthenticated, IsAdminPanelUser]
    http_method_names  = ["get", "patch", "head", "options"]

    def get_queryset(self):
        qs = (Order.objects.select_related("user", "address")
              .prefetch_related("items__product").order_by("-created_at"))
        status_f = self.request.query_params.get("status")
        search   = self.request.query_params.get("search")
        if status_f:
            qs = qs.filter(status=status_f)
        if search:
            qs = qs.filter(Q(user__phone__icontains=search) |
                           Q(user__first_name__icontains=search) |
                           Q(user__last_name__icontains=search) |
                           Q(id__icontains=search))
        return qs

    def get_serializer_class(self):
        if self.action == "list":
            return AdminOrderListSerializer
        return AdminOrderDetailSerializer
