from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.utils import timezone
from django.core.validators import RegexValidator

phone_regex = RegexValidator(
    regex=r'^09\d{9}$',
    message="phone number not valid"
)

class UserManager(BaseUserManager):
    def create_user(self, phone, password=None, **extra_fields):
        if not phone:
            raise ValueError("شماره موبایل الزامی است")
        user = self.model(phone=phone, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, phone, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_verified", True)
        extra_fields.setdefault("role", "superadmin")
        return self.create_user(phone, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [
        ("customer",   "مشتری"),
        ("admin",      "مدیر"),
        ("superadmin", "مدیر ارشد"),
    ]

    phone       = models.CharField(validators=[phone_regex], max_length=11, unique=True, verbose_name="شماره موبایل")
    first_name  = models.CharField(max_length=50, verbose_name="نام")
    last_name   = models.CharField(max_length=50, verbose_name="نام خانوادگی")
    is_verified = models.BooleanField(default=False, verbose_name="تأیید شده")
    is_active   = models.BooleanField(default=True)
    is_staff    = models.BooleanField(default=False)
    # Admin role — only meaningful for staff users. `superadmin` may perform
    # destructive actions (delete) that a plain `admin` cannot.
    role        = models.CharField(max_length=20, choices=ROLE_CHOICES, default="customer", verbose_name="نقش")
    created_at  = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD  = "phone"
    REQUIRED_FIELDS = ["first_name", "last_name"]
    objects = UserManager()

    @property
    def is_admin(self) -> bool:
        """Staff member with an admin/superadmin role — the gate for the panel."""
        return bool(self.is_staff and self.role in ("admin", "superadmin"))

    @property
    def is_superadmin(self) -> bool:
        return bool(self.is_staff and self.role == "superadmin")

    class Meta:
        verbose_name      = "کاربر"
        verbose_name_plural = "کاربران"

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.phone})"


class OTPCode(models.Model):
    phone      = models.CharField(max_length=11,validators=[phone_regex], verbose_name="شماره موبایل")
    code       = models.CharField(max_length=6, verbose_name="کد تأیید")
    is_used    = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name        = "کد OTP"
        verbose_name_plural = "کدهای OTP"
        indexes = [models.Index(fields=["phone", "created_at"])]

    def is_valid(self):
        """کد باید کمتر از ۲ دقیقه پیش ارسال شده و استفاده نشده باشد"""
        age = (timezone.now() - self.created_at).total_seconds()
        return not self.is_used and age < 120

    def __str__(self):
        return f"{self.phone} - {self.code}"


class Address(models.Model):
    user        = models.ForeignKey(User, on_delete=models.CASCADE, related_name="addresses")
    title       = models.CharField(max_length=100, verbose_name="عنوان آدرس")
    province    = models.CharField(max_length=50, verbose_name="استان")
    city        = models.CharField(max_length=50, verbose_name="شهر")
    detail      = models.TextField(verbose_name="آدرس کامل")
    postal_code = models.CharField(max_length=10, verbose_name="کد پستی")
    is_default  = models.BooleanField(default=False, verbose_name="پیش‌فرض")
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name        = "آدرس"
        verbose_name_plural = "آدرس‌ها"

    def save(self, *args, **kwargs):
        if self.is_default:
            Address.objects.filter(user=self.user, is_default=True).update(is_default=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user} - {self.title}"


class AuditLog(models.Model):
    ACTION_CHOICES = [
        ("login",           "ورود"),
        ("logout",          "خروج"),
        ("login_failed",    "ورود ناموفق"),
        ("otp_sent",        "OTP ارسال شد"),
        ("otp_failed",      "OTP نادرست"),
        ("otp_verified",    "OTP تأیید شد"),
        ("register",        "ثبت‌نام"),
        ("password_change", "تغییر رمز"),
        ("order_placed",    "ثبت سفارش"),
        ("payment_success", "پرداخت موفق"),
        ("payment_failed",  "پرداخت ناموفق"),
    ]
    user       = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    action     = models.CharField(max_length=30, choices=ACTION_CHOICES)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    extra_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name        = "لاگ امنیتی"
        verbose_name_plural = "لاگ‌های امنیتی"
        indexes = [models.Index(fields=["user", "action", "created_at"])]
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.action} - {self.ip_address} - {self.created_at}"
