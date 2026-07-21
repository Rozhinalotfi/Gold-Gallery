import logging
import requests
from django.conf import settings
from .models import Transaction
from orders.models import Order

logger = logging.getLogger("goldshop")

# آدرس sandbox زرین‌پال برای تست — در production به https://api.zarinpal.com تغییر بده
ZARINPAL_REQUEST_URL = "https://sandbox.zarinpal.com/pg/v4/payment/request.json"
ZARINPAL_VERIFY_URL  = "https://sandbox.zarinpal.com/pg/v4/payment/verify.json"
ZARINPAL_STARTPAY    = "https://sandbox.zarinpal.com/pg/StartPay/{}"
ZARINPAL_MERCHANT    = getattr(settings, "ZARINPAL_MERCHANT_ID", "XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX")
CALLBACK_URL         = getattr(settings, "ZARINPAL_CALLBACK_URL", "https://yourdomain.com/api/payments/verify/")


def create_payment(order: Order) -> dict:
    """
    ایجاد درخواست پرداخت در زرین‌پال.
    برمیگردونه: {"payment_url": "...", "authority": "..."}
    """
    transaction, _ = Transaction.objects.get_or_create(
        order=order,
        defaults={"amount": order.total_price},
    )

    payload = {
        "merchant_id":  ZARINPAL_MERCHANT,
        "amount":       int(order.total_price),
        "description":  f"پرداخت سفارش #{order.pk}",
        "callback_url": CALLBACK_URL,
        "metadata": {
            "order_id": order.pk,
            "phone":    order.user.phone,
        },
    }

    try:
        response = requests.post(ZARINPAL_REQUEST_URL, json=payload, timeout=15)
        response.raise_for_status()
        data = response.json()

        if data["data"]["code"] == 100:
            authority = data["data"]["authority"]
            transaction.authority = authority
            transaction.save(update_fields=["authority"])
            return {
                "payment_url": ZARINPAL_STARTPAY.format(authority),
                "authority":   authority,
            }
        else:
            logger.error(f"زرین‌پال خطا: {data}")
            raise ValueError("خطا در ایجاد درخواست پرداخت")

    except requests.RequestException as e:
        logger.error(f"خطا در اتصال به زرین‌پال: {e}")
        raise ValueError("خطا در اتصال به درگاه پرداخت")


def verify_payment(authority: str, amount: int) -> dict:
    """
    تأیید پرداخت بعد از بازگشت کاربر از درگاه.
    برمیگردونه: {"success": True/False, "ref_id": "..."}
    """
    payload = {
        "merchant_id": ZARINPAL_MERCHANT,
        "amount":      amount,
        "authority":   authority,
    }

    try:
        response = requests.post(ZARINPAL_VERIFY_URL, json=payload, timeout=15)
        response.raise_for_status()
        data = response.json()

        transaction = Transaction.objects.get(authority=authority)

        if data["data"]["code"] in (100, 101):
            ref_id = str(data["data"]["ref_id"])
            order  = transaction.order

            # Deduct stock exactly once, on first successful verification.
            # code 101 means "already verified", so guard on the order status
            # to stay idempotent if Zarinpal calls back twice.
            if order.status != "paid":
                from django.db import transaction as db_transaction
                from orders.services import deduct_order_stock, InsufficientStock

                try:
                    with db_transaction.atomic():
                        deduct_order_stock(order)
                        order.status = "paid"
                        order.save(update_fields=["status"])
                except InsufficientStock as exc:
                    # Paid but no stock left (rare race) — flag for manual review
                    # instead of silently overselling.
                    logger.error("[stock] oversell on order #%s: %s", order.pk, exc)
                    order.status = "processing"
                    order.save(update_fields=["status"])

            transaction.ref_id = ref_id
            transaction.status = "success"
            transaction.save(update_fields=["ref_id", "status"])

            return {"success": True, "ref_id": ref_id}
        else:
            transaction.status = "failed"
            transaction.save(update_fields=["status"])
            return {"success": False, "ref_id": None}

    except Transaction.DoesNotExist:
        logger.error(f"تراکنش با authority={authority} یافت نشد")
        return {"success": False, "ref_id": None}
    except requests.RequestException as e:
        logger.error(f"خطا در تأیید پرداخت: {e}")
        return {"success": False, "ref_id": None}
