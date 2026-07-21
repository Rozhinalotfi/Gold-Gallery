from django.core.cache import cache
from django.http import JsonResponse


class RateLimitMiddleware:
    
    LIMIT    = 10
    TIMEOUT  = 60  
    PATHS    = ["/api/accounts/"]

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if any(request.path.startswith(p) for p in self.PATHS):
            ip  = self._get_client_ip(request)
            key = f"rl:{ip}:{request.path}"
            hits = cache.get(key, 0)
            if hits >= self.LIMIT:
                return JsonResponse(
                    {"detail": "درخواست‌های زیادی ارسال شده. لطفاً یک دقیقه صبر کنید."},
                    status=429,
                )
            cache.set(key, hits + 1, timeout=self.TIMEOUT)
        return self.get_response(request)

    @staticmethod
    def _get_client_ip(request):
        x_forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
        if x_forwarded:
            return x_forwarded.split(",")[0].strip()
        return request.META.get("REMOTE_ADDR", "")
