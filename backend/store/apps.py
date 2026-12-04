from django.apps import AppConfig


class StoreConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "store"

    def ready(self):
        from django.db.models.signals import post_delete, post_save

        from .cache_utils import bump_cache_version
        from .models import Coupon, Order, PaymentTransaction, Product, Review, User

        def _bump_products(**kwargs):
            bump_cache_version("products")
            bump_cache_version("stats")

        def _bump_coupons(**kwargs):
            bump_cache_version("coupons")
            bump_cache_version("stats")

        def _bump_stats(**kwargs):
            bump_cache_version("stats")

        for sig in (post_save, post_delete):
            sig.connect(_bump_products, sender=Product, weak=False)
            sig.connect(_bump_products, sender=Review, weak=False)
            sig.connect(_bump_coupons, sender=Coupon, weak=False)
            sig.connect(_bump_stats, sender=Order, weak=False)
            sig.connect(_bump_stats, sender=PaymentTransaction, weak=False)
            sig.connect(_bump_stats, sender=User, weak=False)
