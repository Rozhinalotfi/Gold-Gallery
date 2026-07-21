from django.apps import AppConfig

class ProductsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'products'
    verbose_name = 'محصولات'

    def ready(self):
        # Register media-cleanup + cache-invalidation signal handlers.
        from . import signals  # noqa: F401
