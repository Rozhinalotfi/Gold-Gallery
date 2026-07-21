from rest_framework.permissions import BasePermission


class IsOwner(BasePermission):
    """فقط صاحب object میتواند به آن دسترسی داشته باشد"""

    def has_object_permission(self, request, view, obj):
        return obj.user == request.user


class IsAdminPanelUser(BasePermission):
    """Gate for every admin-panel endpoint: an authenticated staff user with an
    admin/superadmin role. Customers (even authenticated) are rejected."""

    message = "دسترسی به پنل مدیریت مجاز نیست."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and getattr(user, "is_admin", False))


class IsSuperAdmin(BasePermission):
    """Stricter gate for destructive actions (delete) — superadmin only."""

    message = "این عملیات تنها برای مدیر ارشد مجاز است."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and getattr(user, "is_superadmin", False))


class IsVerifiedUser(BasePermission):
    """فقط کاربرانی که شماره موبایلشان با OTP تأیید شده"""

    message = "برای این عملیات باید شماره موبایل خود را تأیید کرده باشید."

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.is_verified
        )
