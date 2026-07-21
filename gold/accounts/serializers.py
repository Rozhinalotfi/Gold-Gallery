import re

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import User, Address


class RequestOTPSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=11)

    def validate_phone(self, value):
        if not re.fullmatch(r"09\d{9}", value):
            raise serializers.ValidationError("شماره موبایل معتبر نیست (مثال: 09123456789)")
        return value


class VerifyOTPSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=11)
    code  = serializers.CharField(max_length=6, min_length=6)

    def validate_phone(self, value):
        if not re.fullmatch(r"09\d{9}", value):
            raise serializers.ValidationError("شماره موبایل معتبر نیست")
        return value

    def validate_code(self, value):
        if not value.isdigit():
            raise serializers.ValidationError("کد تأیید باید عددی باشد")
        return value


class SetPasswordSerializer(serializers.Serializer):
    phone      = serializers.CharField(max_length=11)
    first_name = serializers.CharField(max_length=50)
    last_name  = serializers.CharField(max_length=50)
    password   = serializers.CharField(write_only=True, min_length=8)
    confirm    = serializers.CharField(write_only=True)

    def validate_phone(self, value):
        if not re.fullmatch(r"09\d{9}", value):
            raise serializers.ValidationError("شماره موبایل معتبر نیست")
        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate(self, data):
        if data["password"] != data["confirm"]:
            raise serializers.ValidationError({"confirm": "رمزهای عبور یکسان نیستند"})
        return data


class LoginSerializer(serializers.Serializer):
    phone    = serializers.CharField(max_length=11)
    password = serializers.CharField(write_only=True)


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = ["id", "phone", "first_name", "last_name", "is_verified", "created_at"]
        read_only_fields = ["id", "phone", "is_verified", "created_at"]


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Address
        fields = ["id", "title", "province", "city", "detail", "postal_code", "is_default", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_postal_code(self, value):
        if not re.fullmatch(r"\d{10}", value):
            raise serializers.ValidationError("کد پستی باید ۱۰ رقم باشد")
        return value
