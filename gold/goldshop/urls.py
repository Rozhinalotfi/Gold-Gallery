from django.contrib import admin
from django.urls import path, include, re_path
from rest_framework_simplejwt.views import TokenRefreshView

from goldshop.media_serve import serve_media

urlpatterns = [
    path("admin/", admin.site.urls),


    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),


    path("api/accounts/",  include("accounts.urls")),
    path("api/products/",  include("products.urls")),
    path("api/orders/",    include("orders.urls")),
    path("api/payments/",  include("payments.urls")),
    path("api/admin/",     include("adminpanel.urls")),

    # Serve uploaded media with a correct Content-Type, in dev AND prod.
    # (See goldshop/media_serve.py for the why.)
    re_path(r"^media/(?P<path>.*)$", serve_media, name="media"),
]
