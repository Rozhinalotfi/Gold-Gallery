import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken
from accounts.models import User

@pytest.fixture
def api_client():
    """کلاینت معمولی برای تست‌های عمومی"""
    return APIClient(**{'SERVER_NAME': 'testserver', 'wsgi.url_scheme': 'https'})

@pytest.fixture
def verified_user(db):
    """ساخت کاربر و عبور دادن او از گیت‌های امنیتی Views"""
    user = User.objects.create_user(
        phone="09123456789",
        password="TestPass@123",
        first_name="تست",
        last_name="کاربر"
    )
    # فعال کردن فیلدهای امنیتی برای عبور از شرط لاگین و IsVerifiedUser
    user.is_active = True
    user.is_verified = True  # کلید حل مشکل اینجاست!
    user.save()
    return user

@pytest.fixture
def auth_client(verified_user):
    """ساخت کلاینت احراز هویت شده با توکن واقعی JWT"""
    client = APIClient(**{'SERVER_NAME': 'testserver', 'wsgi.url_scheme': 'https'})
    
    # تولید توکن معتبر
    refresh = RefreshToken.for_user(verified_user)
    access_token = str(refresh.access_token)
    
    # تزریق توکن به هدر درخواست‌ها
    client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
    return client