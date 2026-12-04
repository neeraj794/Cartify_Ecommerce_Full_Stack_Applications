from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AddressViewSet,
    CartItemViewSet,
    CouponViewSet,
    OrderViewSet,
    ProductViewSet,
    UserViewSet,
    WishlistViewSet,
    admin_stats_view,
    forgot_password_view,
    health_view,
    login_view,
    logout_view,
    me_view,
    register_view,
    reset_password_view,
    validate_coupon_view,
)

router = DefaultRouter()
router.register(r"products", ProductViewSet, basename="product")
router.register(r"users", UserViewSet, basename="user")
router.register(r"addresses", AddressViewSet, basename="address")
router.register(r"wishlist", WishlistViewSet, basename="wishlist")
router.register(r"coupons", CouponViewSet, basename="coupon")
router.register(r"carts", CartItemViewSet, basename="cart")
router.register(r"orders", OrderViewSet, basename="order")

urlpatterns = [
    path("health/", health_view, name="health"),
    path("auth/login/", login_view, name="auth-login"),
    path("auth/register/", register_view, name="auth-register"),
    path("auth/logout/", logout_view, name="auth-logout"),
    path("auth/me/", me_view, name="auth-me"),
    path("auth/forgot-password/", forgot_password_view, name="auth-forgot-password"),
    path("auth/reset-password/", reset_password_view, name="auth-reset-password"),
    path("coupons/validate/", validate_coupon_view, name="coupon-validate"),
    path("admin/stats/", admin_stats_view, name="admin-stats"),
    path("", include(router.urls)),
]
