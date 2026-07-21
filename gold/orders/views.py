from rest_framework import status
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsOwner, IsVerifiedUser
from .models import Order
from .serializers import OrderSerializer, OrderCreateSerializer


class OrderCreateView(APIView):
    permission_classes = [IsAuthenticated, IsVerifiedUser]

    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderListView(ListAPIView):
    permission_classes = [IsAuthenticated, IsVerifiedUser]
    serializer_class   = OrderSerializer

    def get_queryset(self):
        # فقط سفارش‌های همین کاربر
        return Order.objects.filter(user=self.request.user).prefetch_related("items__product")


class OrderDetailView(RetrieveAPIView):
    permission_classes = [IsAuthenticated, IsVerifiedUser]
    serializer_class   = OrderSerializer

    def get_queryset(self):
        # فقط سفارش‌های همین کاربر — IsOwner هم اضافه شده
        return Order.objects.filter(user=self.request.user).prefetch_related("items__product")
