from django.urls import path
from .views import (
    RequestOTPView, VerifyOTPView, RegisterView,
    LoginView, LogoutView, ProfileView,
    AddressListCreateView, AddressDeleteView,
)

urlpatterns = [
    path("otp/request/",  RequestOTPView.as_view(),      name="otp-request"),
    path("otp/verify/",   VerifyOTPView.as_view(),       name="otp-verify"),
    path("register/",     RegisterView.as_view(),         name="register"),
    path("login/",        LoginView.as_view(),            name="login"),
    path("logout/",       LogoutView.as_view(),           name="logout"),
    path("profile/",      ProfileView.as_view(),          name="profile"),
    path("addresses/",    AddressListCreateView.as_view(), name="address-list"),
    path("addresses/<int:pk>/", AddressDeleteView.as_view(), name="address-delete"),
]
