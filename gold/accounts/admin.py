from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, OTPCode, Address, AuditLog
from .forms import CustomUserCreationForm, CustomUserChangeForm

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    add_form = CustomUserCreationForm
    form = CustomUserChangeForm

    list_display    = ["phone", "first_name", "last_name", "is_verified", "is_active", "created_at"]
    list_filter     = ["is_verified", "is_active", "is_staff"]
    search_fields   = ["phone", "first_name", "last_name"]
    ordering        = ["-created_at"]
    fieldsets = (
        (None,            {"fields": ("phone", "password")}),
        ("اطلاعات شخصی", {"fields": ("first_name", "last_name")}),
        ("دسترسی‌ها",    {"fields": ("is_active", "is_staff", "is_superuser", "is_verified", "groups", "user_permissions")}),
    )
    add_fieldsets = (
        (None, {"classes": ("wide",), "fields": ("phone", "first_name", "last_name", "password")}),
    )


@admin.register(OTPCode)
class OTPCodeAdmin(admin.ModelAdmin):
    list_display  = ["phone", "code", "is_used", "created_at"]
    list_filter   = ["is_used"]
    search_fields = ["phone"]
    ordering      = ["-created_at"]


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display  = ["user", "title", "city", "is_default"]
    search_fields = ["user__phone", "city"]


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display  = ["action", "user", "ip_address", "created_at"]
    list_filter   = ["action"]
    search_fields = ["user__phone", "ip_address"]
    ordering      = ["-created_at"]
    readonly_fields = ["user", "action", "ip_address", "user_agent", "extra_data", "created_at"]
