from django.contrib.auth import authenticate
from rest_framework import status
from rest_framework.generics import RetrieveUpdateAPIView, ListCreateAPIView, DestroyAPIView
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from .models import User, Address
from .permissions import IsVerifiedUser, IsOwner
from .serializers import (
    RequestOTPSerializer, VerifyOTPSerializer, SetPasswordSerializer,
    LoginSerializer, ProfileSerializer, AddressSerializer,
)
from .services import send_otp, verify_otp, log_action


class RequestOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RequestOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        phone = serializer.validated_data["phone"]
        try:
            send_otp(phone)
            log_action(request, "otp_sent", extra={"phone": phone})
            return Response({"detail": "کد تأیید ارسال شد"})
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_429_TOO_MANY_REQUESTS)


class VerifyOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        phone = serializer.validated_data["phone"]
        code  = serializer.validated_data["code"]

        if verify_otp(phone, code):
            log_action(request, "otp_verified", extra={"phone": phone})
            return Response({"detail": "شماره موبایل تأیید شد. رمز عبور خود را تعیین کنید."})

        log_action(request, "otp_failed", extra={"phone": phone})
        return Response({"detail": "کد نامعتبر یا منقضی شده است"}, status=status.HTTP_400_BAD_REQUEST)


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = SetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user, created = User.objects.get_or_create(phone=data["phone"])
        user.first_name  = data["first_name"]
        user.last_name   = data["last_name"]
        user.is_verified = True
        user.set_password(data["password"])  # hash با PBKDF2+SHA256
        user.save()

        log_action(request, "register", user=user)

        # صدور توکن بعد از ثبت‌نام
        refresh = RefreshToken.for_user(user)
        return Response({
            "detail": "ثبت‌نام با موفقیت انجام شد",
            "access":  str(refresh.access_token),
            "refresh": str(refresh),
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        phone    = serializer.validated_data["phone"]
        password = serializer.validated_data["password"]

        user = authenticate(request, username=phone, password=password)
        if not user:
            log_action(request, "login_failed", extra={"phone": phone})
            return Response({"detail": "شماره موبایل یا رمز عبور اشتباه است"}, status=status.HTTP_401_UNAUTHORIZED)

        if not user.is_verified:
            return Response({"detail": "شماره موبایل تأیید نشده است"}, status=status.HTTP_403_FORBIDDEN)

        log_action(request, "login", user=user)
        refresh = RefreshToken.for_user(user)
        return Response({
            "access":  str(refresh.access_token),
            "refresh": str(refresh),
        })


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            refresh = RefreshToken(request.data.get("refresh"))
            refresh.blacklist()  # توکن رو باطل کن
            log_action(request, "logout", user=request.user)
            return Response({"detail": "خروج موفق"})
        except TokenError:
            return Response({"detail": "توکن نامعتبر است"}, status=status.HTTP_400_BAD_REQUEST)


class ProfileView(RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated, IsVerifiedUser]
    serializer_class   = ProfileSerializer

    def get_object(self):
        # ID از URL نمیگیریم — همیشه کاربر جاری
        return self.request.user


class AddressListCreateView(ListCreateAPIView):
    permission_classes = [IsAuthenticated, IsVerifiedUser]
    serializer_class   = AddressSerializer

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class AddressDeleteView(DestroyAPIView):
    permission_classes = [IsAuthenticated, IsVerifiedUser, IsOwner]
    serializer_class   = AddressSerializer

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)
