from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsVerifiedUser
from orders.models import Order
from .services import create_payment, verify_payment


class PaymentRequestView(APIView):
    permission_classes = [IsAuthenticated, IsVerifiedUser]

    def post(self, request):
        order_id = request.data.get("order_id")
        try:
            order = Order.objects.get(pk=order_id, user=request.user, status="pending")
        except Order.DoesNotExist:
            return Response({"detail": "سفارش یافت نشد"}, status=status.HTTP_404_NOT_FOUND)

        try:
            result = create_payment(order)
            return Response(result)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class PaymentVerifyView(APIView):
    """این endpoint callback زرین‌پال هست — بدون authentication"""
    permission_classes = [AllowAny]

    def get(self, request):
        authority = request.query_params.get("Authority")
        status_param = request.query_params.get("Status")

        if status_param != "OK" or not authority:
            return Response({"detail": "پرداخت لغو شد"}, status=status.HTTP_400_BAD_REQUEST)

        from .models import Transaction
        try:
            transaction = Transaction.objects.get(authority=authority)
            amount = int(transaction.amount)
        except Transaction.DoesNotExist:
            return Response({"detail": "تراکنش یافت نشد"}, status=status.HTTP_404_NOT_FOUND)

        result = verify_payment(authority, amount)
        if result["success"]:
            return Response({"detail": "پرداخت موفق", "ref_id": result["ref_id"]})
        return Response({"detail": "پرداخت ناموفق"}, status=status.HTTP_400_BAD_REQUEST)
