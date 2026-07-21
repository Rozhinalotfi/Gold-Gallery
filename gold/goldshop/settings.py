import environ
from datetime import timedelta
from pathlib import Path
import sys
BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env()
environ.Env.read_env(BASE_DIR / ".env")

# ─── Core ───────────────────────────────────────────────────────────────────
SECRET_KEY   = env("SECRET_KEY")
DEBUG        = env.bool("DEBUG", default=False)
ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=["localhost"])

AUTH_USER_MODEL = "accounts.User"

# ─── Apps ────────────────────────────────────────────────────────────────────
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    "channels",
    "django_celery_beat",
    "gold_engine",
    "products",
    "accounts",
    "orders",
    "payments",
    "adminpanel",
]

# ─── Middleware ───────────────────────────────────────────────────────────────
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "middleware.rate_limit.RateLimitMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "goldshop.urls"
ASGI_APPLICATION = "goldshop.asgi.application"
WSGI_APPLICATION = "goldshop.wsgi.application"

# ─── Templates ───────────────────────────────────────────────────────────────
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

# ─── Database ────────────────────────────────────────────────────────────────
# Use SQLite for local development when DEBUG is True to avoid requiring
# a PostgreSQL server. In production (DEBUG=False) the project will use
# PostgreSQL as configured below.
if DEBUG:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }
else:
    DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}

# ─── Password Validators ──────────────────────────────────────────────────────
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
     "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# ─── Internationalization ─────────────────────────────────────────────────────
LANGUAGE_CODE = "fa-ir"
TIME_ZONE     = "Asia/Tehran"
USE_I18N      = True
USE_TZ        = True

# ─── Static & Media ───────────────────────────────────────────────────────────
STATIC_URL  = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL   = "/media/"
MEDIA_ROOT  = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ─── Cache ───────────────────────────────────────────────────────────────────
# Local in-process cache (no external dependency, never fails). Used for the
# small public category list, invalidated precisely on category writes via
# products.signals — never a full flush. Swap to RedisCache in production for
# cross-process invalidation; the cache.py helpers stay identical.
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "gold-gallery-default",
    },
}

# ─── DRF ─────────────────────────────────────────────────────────────────────
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
    ],
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "30/minute",
        "user": "100/minute",
    },
}

# ─── JWT ─────────────────────────────────────────────────────────────────────
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME":           timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME":          timedelta(days=7),
    "ROTATE_REFRESH_TOKENS":           True,
    "BLACKLIST_AFTER_ROTATION":        True,
    "UPDATE_LAST_LOGIN":               True,
    "ALGORITHM":                       "HS256",
    "AUTH_HEADER_TYPES":               ("Bearer",),
    "AUTH_TOKEN_CLASSES":              ("rest_framework_simplejwt.tokens.AccessToken",),
}

# ─── CORS ────────────────────────────────────────────────────────────────────
# Allow all origins in development; in production list explicit origins.
CORS_ALLOW_ALL_ORIGINS = True
CORS_ALLOW_CREDENTIALS = True

# ─── Security Headers ─────────────────────────────────────────────────────────
IS_TESTING = 'test' in sys.argv or any('pytest' in arg for arg in sys.argv)

# ۲. بازنویسی منطق شما با در نظر گرفتن محیط تست
SECURE_SSL_REDIRECT             = False if IS_TESTING else (not DEBUG)
SESSION_COOKIE_SECURE           = False if IS_TESTING else (not DEBUG)
CSRF_COOKIE_SECURE              = False

# باقی تنظیمات امنیتی شما بدون تغییر باقی بمانند:
SECURE_HSTS_SECONDS             = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS  = True
SECURE_HSTS_PRELOAD             = True
SECURE_BROWSER_XSS_FILTER       = True
SECURE_CONTENT_TYPE_NOSNIFF     = True
X_FRAME_OPTIONS                 = "DENY"
# ─── Channels (WebSocket) ────────────────────────────────────────────────────
CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels_redis.core.RedisChannelLayer",
        "CONFIG": {
            "hosts": [env("REDIS_URL", default="redis://localhost:6379/0")],
        },
    }
}

# ─── Celery ──────────────────────────────────────────────────────────────────
CELERY_BROKER_URL        = env("REDIS_URL", default="redis://localhost:6379/0")
CELERY_RESULT_BACKEND    = env("REDIS_URL", default="redis://localhost:6379/0")
CELERY_ACCEPT_CONTENT    = ["json"]
CELERY_TASK_SERIALIZER   = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE          = "Asia/Tehran"

CELERY_BEAT_SCHEDULE = {
    "fetch-gold-price-every-10-minutes": {
        "task":     "gold_engine.tasks.fetch_gold_price",
        "schedule": 600.0,  # هر ۱۰ دقیقه
    },
}

# ─── Gold price API ──────────────────────────────────────────────────────────
GOLD_API_URL = env(
    "GOLD_API_URL",
    default="https://milli.gold/api/v1/public/milli-price/external",
)

# Factor to convert the raw API `price18` into a per-gram price in the shop's
# display currency. The milli.gold value is NOT per-gram in Toman, so this must
# be set to match the unit (e.g. 100 if price18 is Rial-per-milligram and the
# shop displays Toman). Default 1 = use the value as-is.
GOLD_PRICE_PER_GRAM_FACTOR = env.float("GOLD_PRICE_PER_GRAM_FACTOR", default=1)

# ─── Kaveh Negar ─────────────────────────────────────────────────────────────
KAVEH_NEGAR_TOKEN = env("KAVEH_NEGAR_TOKEN", default="")

# ─── Logging ─────────────────────────────────────────────────────────────────
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "verbose": {
            "format": "{levelname} {asctime} {module} {process:d} {message}",
            "style": "{",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
        },
        "file": {
            "level":        "WARNING",
            "class":        "logging.handlers.RotatingFileHandler",
            "filename":     BASE_DIR / "logs/django.log",
            "maxBytes":     1024 * 1024 * 10,
            "backupCount":  5,
            "formatter":    "verbose",
        },
        "security_file": {
            "level":        "INFO",
            "class":        "logging.handlers.RotatingFileHandler",
            "filename":     BASE_DIR / "logs/security.log",
            "maxBytes":     1024 * 1024 * 10,
            "backupCount":  10,
            "formatter":    "verbose",
        },
    },
    "loggers": {
        "django.security": {
            "handlers": ["security_file", "console"],
            "level":    "INFO",
            "propagate": False,
        },
        "goldshop": {
            "handlers": ["file", "console"],
            "level":    "WARNING",
        },
    },
}
