import random
import logging
from datetime import timedelta

import requests
from django.conf import settings
from django.utils import timezone

from .models import OTPCode, AuditLog

logger = logging.getLogger("goldshop")


def get_client_ip(request) -> str:
    x_forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if x_forwarded:
        return x_forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR", "")


def send_otp(phone: str) -> None:
    """
    ارسال کد OTP با کاوه‌نگار.
    قبل از ارسال چک میکنه که در ۲ دقیقه گذشته بیشتر از ۳ بار درخواست نداده باشه.
    """
    recent_count = OTPCode.objects.filter(
        phone=phone,
        created_at__gte=timezone.now() - timedelta(minutes=2),
    ).count()

    if recent_count >= 3:
        raise ValueError("تعداد درخواست کد تأیید بیش از حد مجاز است. لطفاً ۲ دقیقه صبر کنید.")

    # کدهای قبلی استفاده نشده رو باطل کن
    OTPCode.objects.filter(phone=phone, is_used=False).update(is_used=True)

    code = str(random.randint(100000, 999999))
    OTPCode.objects.create(phone=phone, code=code)

    try:
        token = settings.KAVEH_NEGAR_TOKEN
        response = requests.post(
            f"https://api.kavenegar.com/v1/{token}/verify/lookup.json",
            data={
                "receptor": phone,
                "token":    code,
                "template": "verify",
            },
            timeout=10,
        )
        response.raise_for_status()
    except requests.RequestException as e:
        logger.error(f"خطا در ارسال OTP به {phone}: {e}")
        raise ValueError("خطا در ارسال پیامک. لطفاً دوباره تلاش کنید.")


def verify_otp(phone: str, code: str) -> bool:
    """
    تأیید کد OTP.
    اگر کد نادرست یا منقضی شده باشد False برمیگردونه.
    """
    otp = OTPCode.objects.filter(
        phone=phone,
        code=code,
        is_used=False,
        created_at__gte=timezone.now() - timedelta(minutes=2),
    ).last()

    if not otp:
        return False

    otp.is_used = True
    otp.save(update_fields=["is_used"])
    return True


def log_action(request, action: str, user=None, extra: dict = None) -> None:
    """ثبت رویداد امنیتی در AuditLog"""
    try:
        AuditLog.objects.create(
            user=user,
            action=action,
            ip_address=get_client_ip(request),
            user_agent=request.META.get("HTTP_USER_AGENT", "")[:500],
            extra_data=extra or {},
        )
    except Exception as e:
        logger.error(f"خطا در ثبت audit log: {e}")
