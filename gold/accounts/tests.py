# accounts/tests.py — بساز
import pytest
from django.urls import reverse
from unittest.mock import patch
from accounts.models import OTPCode, User


@pytest.mark.django_db
class TestOTP:
    def test_request_otp_valid_phone(self, api_client):
        with patch("accounts.views.send_otp") as mock_send:
            res = api_client.post("/api/accounts/otp/request/", {"phone": "09123456789"})
        assert res.status_code == 200
        mock_send.assert_called_once_with("09123456789")

    def test_request_otp_invalid_phone(self, api_client):
        res = api_client.post("/api/accounts/otp/request/", {"phone": "12345"})
        assert res.status_code == 400

    def test_verify_otp_correct_code(self, api_client, db):
        OTPCode.objects.create(phone="09123456789", code="123456")
        res = api_client.post("/api/accounts/otp/verify/", {
            "phone": "09123456789",
            "code":  "123456",
        })
        assert res.status_code == 200

    def test_verify_otp_wrong_code(self, api_client, db):
        OTPCode.objects.create(phone="09123456789", code="123456")
        res = api_client.post("/api/accounts/otp/verify/", {
            "phone": "09123456789",
            "code":  "000000",
        })
        assert res.status_code == 400


@pytest.mark.django_db
class TestRegisterAndLogin:
    def setup_verified_otp(self):
        OTPCode.objects.create(phone="09111111111", code="111111")
        # OTP رو تأیید کن
        from accounts.services import verify_otp
        verify_otp("09111111111", "111111")

    def test_register_success(self, api_client, db):
        # ابتدا OTP تأیید شده داریم
        OTPCode.objects.create(phone="09111111111", code="111111", is_used=True)
        res = api_client.post("/api/accounts/register/", {
            "phone":      "09111111111",
            "first_name": "رضا",
            "last_name":  "احمدی",
            "password":   "StrongPass@99",
            "confirm":    "StrongPass@99",
        })
        assert res.status_code == 201
        assert "access" in res.data
        assert User.objects.filter(phone="09111111111").exists()

    def test_register_password_mismatch(self, api_client, db):
        res = api_client.post("/api/accounts/register/", {
            "phone":      "09111111111",
            "first_name": "رضا",
            "last_name":  "احمدی",
            "password":   "StrongPass@99",
            "confirm":    "WrongPass@99",
        })
        assert res.status_code == 400

    def test_login_success(self, api_client, verified_user):
        res = api_client.post("/api/accounts/login/", {
            "phone":    "09123456789",
            "password": "TestPass@123",
        })
        assert res.status_code == 200
        assert "access" in res.data
        assert "refresh" in res.data

    def test_login_wrong_password(self, api_client, verified_user):
        res = api_client.post("/api/accounts/login/", {
            "phone":    "09123456789",
            "password": "WrongPassword",
        })
        assert res.status_code == 401


@pytest.mark.django_db
class TestProfile:
    def test_profile_authenticated(self, auth_client, verified_user):
        res = auth_client.get("/api/accounts/profile/")
        assert res.status_code == 200
        assert res.data["phone"] == "09123456789"

    def test_profile_unauthenticated(self, api_client):
        res = api_client.get("/api/accounts/profile/")
        assert res.status_code == 401