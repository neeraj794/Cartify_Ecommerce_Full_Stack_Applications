import hashlib
import random
import uuid
from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import connection, transaction
from django.db.models import Count, Q, Sum
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .cache_utils import bump_cache_version, get_cache_version
from .models import (
    Address,
    CartItem,
    Coupon,
    Order,
    OrderItem,
    PasswordResetCode,
    PaymentTransaction,
    Product,
    Review,
    WishlistItem,
)
from .permissions import IsAdminRole
from .pricing import calculate_order_totals, validate_and_format_payment
from .serializers import (
    AddressSerializer,
    CartItemSerializer,
    CouponCreateSerializer,
    CouponSerializer,
    OrderSerializer,
    ProductSerializer,
    ReviewSerializer,
    UserSerializer,
    WishlistItemSerializer,
)

User = get_user_model()


def _batch_restore_stock(order_items):
    """Restore product stock across all order items using one batched SQL UPDATE."""
    deltas = {}
    for oi in order_items:
        if oi.product_id:
            deltas[oi.product_id] = deltas.get(oi.product_id, 0) + oi.quantity
    if not deltas:
        return
    products = Product.objects.select_for_update().in_bulk(deltas.keys())
    for pid, qty in deltas.items():
        if pid in products:
            products[pid].stock += qty
    Product.objects.bulk_update(products.values(), ["stock"])
    bump_cache_version("products")


@api_view(["GET"])
@permission_classes([AllowAny])
def health_view(request):
    """Verify API and MySQL database connectivity."""
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")
        cursor.fetchone()
    return Response({"status": "ok", "database": connection.vendor})


@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    """Authenticate an admin or customer and return an auth token."""
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or ""
    portal = (request.data.get("portal") or "").strip().lower()

    if not email or not password:
        return Response(
            {"detail": "Email and password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = User.objects.filter(email__iexact=email).first()
    if not user:
        return Response(
            {"detail": "Invalid email address."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    if not user.check_password(password):
        return Response(
            {"detail": "Invalid password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    if not user.is_active:
        return Response(
            {"detail": "Account is inactive."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if portal == "admin" and user.role != User.ROLE_ADMIN and not user.is_staff:
        return Response(
            {"detail": "Admin credentials are required for the Admin portal."},
            status=status.HTTP_403_FORBIDDEN,
        )

    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "user": UserSerializer(user).data})


@api_view(["POST"])
@permission_classes([AllowAny])
def register_view(request):
    """Public customer registration endpoint."""
    payload = request.data.copy()
    payload["role"] = User.ROLE_CUSTOMER
    serializer = UserSerializer(data=payload)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    token, _ = Token.objects.get_or_create(user=user)
    return Response(
        {"token": token.key, "user": UserSerializer(user).data},
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """Invalidate the caller's auth token."""
    Token.objects.filter(user=request.user).delete()
    return Response({"detail": "Logged out successfully."})


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def me_view(request):
    """Return or update the authenticated user's profile."""
    if request.method == "GET":
        return Response(UserSerializer(request.user).data)

    allowed_fields = {"firstname", "surname", "phone", "dob", "place"}
    update_data = {k: v for k, v in request.data.items() if k in allowed_fields}
    serializer = UserSerializer(request.user, data=update_data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)


@api_view(["POST"])
@permission_classes([AllowAny])
def forgot_password_view(request):
    """Generate a 6-digit password reset code for an existing account."""
    email = (request.data.get("email") or "").strip().lower()
    if not email:
        return Response(
            {"detail": "Email is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = User.objects.filter(email__iexact=email).first()
    if not user:
        return Response(
            {"detail": "No account found with that email address."},
            status=status.HTTP_404_NOT_FOUND,
        )

    PasswordResetCode.objects.filter(user=user, is_used=False).update(is_used=True)
    code = f"{random.randint(100000, 999999)}"
    PasswordResetCode.objects.create(
        user=user,
        code=code,
        expires_at=timezone.now() + timedelta(minutes=15),
    )

    payload = {
        "detail": "Verification code generated. Use it within 15 minutes to reset your password.",
    }
    if settings.DEBUG:
        payload["reset_code"] = code
    return Response(payload)


@api_view(["POST"])
@permission_classes([AllowAny])
def reset_password_view(request):
    """Verify the 6-digit reset code and update the user's password."""
    email = (request.data.get("email") or "").strip().lower()
    code = (request.data.get("code") or "").strip()
    new_password = request.data.get("new_password") or ""

    if not email or not code or len(new_password) < 6:
        return Response(
            {"detail": "Email, 6-digit code, and a new password (min 6 chars) are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = User.objects.filter(email__iexact=email).first()
    if not user:
        return Response(
            {"detail": "Account not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    reset_entry = (
        PasswordResetCode.objects.filter(
            user=user,
            code=code,
            is_used=False,
            expires_at__gte=timezone.now(),
        )
        .order_by("-created_at")
        .first()
    )
    if not reset_entry:
        return Response(
            {"detail": "Invalid or expired verification code."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user.set_password(new_password)
    user.save(update_fields=["password"])
    reset_entry.is_used = True
    reset_entry.save(update_fields=["is_used"])
    Token.objects.filter(user=user).delete()

    return Response({"detail": "Password has been reset successfully. Please sign in."})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def validate_coupon_view(request):
    """Preview subtotal, promo discount, tax, shipping, and total for the caller's cart."""
    cart_items = list(
        CartItem.objects.select_related("product")
        .only("id", "quantity", "product__id", "product__price")
        .filter(user=request.user)
    )
    totals = calculate_order_totals(cart_items, request.data.get("coupon_code", ""))
    coupon = totals["coupon"]
    return Response(
        {
            "valid": True,
            "coupon_code": coupon.code if coupon else "",
            "description": coupon.description if coupon else "",
            "subtotal": float(totals["subtotal"]),
            "discount": float(totals["discount"]),
            "tax": float(totals["tax"]),
            "shipping": float(totals["shipping"]),
            "total": float(totals["total"]),
        }
    )


@api_view(["GET"])
@permission_classes([IsAdminRole])
def admin_stats_view(request):
    """Return cached storewide MySQL analytics for the Admin dashboard."""
    cache_key = f"stats:v{get_cache_version('stats')}"
    cached = cache.get(cache_key)
    if cached is not None:
        return Response(cached)

    order_agg = Order.objects.aggregate(
        total_orders=Count("id"),
        total_revenue=Sum(
            "total_amount", filter=~Q(status=Order.STATUS_CANCELLED)
        ),
    )
    status_counts = dict(
        Order.objects.values_list("status").annotate(count=Count("id"))
    )
    payment_breakdown = list(
        PaymentTransaction.objects.values("payment_method", "payment_status")
        .annotate(count=Count("id"), total=Sum("amount"))
        .order_by("-count")
    )
    low_stock = list(
        Product.objects.filter(stock__lte=5)
        .values("id", "title", "stock", "category")[:6]
    )

    data = {
        "total_products": Product.objects.count(),
        "total_customers": User.objects.filter(role=User.ROLE_CUSTOMER).count(),
        "total_orders": order_agg["total_orders"] or 0,
        "total_revenue": float(order_agg["total_revenue"] or Decimal("0.00")),
        "active_coupons": Coupon.objects.filter(is_active=True).count(),
        "status_counts": status_counts,
        "payment_breakdown": [
            {
                "payment_method": row["payment_method"],
                "payment_status": row["payment_status"],
                "count": row["count"],
                "total": float(row["total"] or 0),
            }
            for row in payment_breakdown
        ],
        "low_stock_products": low_stock,
    }
    cache.set(cache_key, data, 120)
    return Response(data)


class ProductViewSet(viewsets.ModelViewSet):
    """Catalog CRUD: O(1) cached public read access, admin-only write access."""

    serializer_class = ProductSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "reviews"] and self.request.method == "GET":
            return [AllowAny()]
        if self.action == "reviews" and self.request.method == "POST":
            return [IsAuthenticated()]
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        queryset = Product.objects.all()
        category = (self.request.query_params.get("category") or "").strip()
        search = (self.request.query_params.get("search") or "").strip()
        sort = (self.request.query_params.get("sort") or "").strip()

        if category and category.lower() != "all":
            queryset = queryset.filter(category__iexact=category)
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(category__icontains=search)
            )
        if sort == "price_asc":
            queryset = queryset.order_by("price", "id")
        elif sort == "price_desc":
            queryset = queryset.order_by("-price", "id")
        elif sort == "rating":
            queryset = queryset.order_by("-rating_rate", "-rating_count", "id")
        return queryset

    def list(self, request, *args, **kwargs):
        raw_params = f"{request.query_params.get('category', '')}|{request.query_params.get('search', '')}|{request.query_params.get('sort', '')}"
        digest = hashlib.md5(raw_params.encode("utf-8")).hexdigest()[:12]
        cache_key = f"products:v{get_cache_version('products')}:list:{digest}"
        cached = cache.get(cache_key)
        if cached is not None:
            return Response(cached)
        response = super().list(request, *args, **kwargs)
        cache.set(cache_key, response.data, 180)
        return response

    def retrieve(self, request, *args, **kwargs):
        cache_key = f"products:v{get_cache_version('products')}:detail:{kwargs.get('pk')}"
        cached = cache.get(cache_key)
        if cached is not None:
            return Response(cached)
        response = super().retrieve(request, *args, **kwargs)
        cache.set(cache_key, response.data, 180)
        return response

    @action(detail=True, methods=["get", "post"], url_path="reviews")
    def reviews(self, request, pk=None):
        """List or submit customer reviews for a product and recalculate ratings."""
        product = self.get_object()
        if request.method == "GET":
            qs = product.reviews.select_related("user").all()
            return Response(ReviewSerializer(qs, many=True).data)

        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            review, created = Review.objects.update_or_create(
                user=request.user,
                product=product,
                defaults={
                    "rating": serializer.validated_data["rating"],
                    "comment": serializer.validated_data.get("comment", "").strip(),
                },
            )
            agg = product.reviews.aggregate(total_rating=Sum("rating"), count=Count("id"))
            review_count = agg["count"] or 0
            if review_count > 0:
                avg = Decimal(agg["total_rating"]) / Decimal(review_count)
                product.rating_rate = avg.quantize(Decimal("0.01"))
                product.rating_count = review_count
                product.save(update_fields=["rating_rate", "rating_count"])

        return Response(
            ReviewSerializer(review).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class UserViewSet(viewsets.ModelViewSet):
    """Admin user management endpoints."""

    serializer_class = UserSerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        show_all = self.request.query_params.get("all", "").lower() == "true"
        if show_all:
            return User.objects.all()
        return User.objects.filter(role=User.ROLE_CUSTOMER)

    def perform_create(self, serializer):
        role = self.request.data.get("role") or User.ROLE_CUSTOMER
        serializer.save(role=role)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.id == request.user.id:
            return Response(
                {"detail": "You cannot delete your own active admin account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)


class AddressViewSet(viewsets.ModelViewSet):
    """Customer saved shipping addresses."""

    serializer_class = AddressSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        is_default = serializer.validated_data.get("is_default", False)
        if is_default:
            Address.objects.filter(user=self.request.user).update(is_default=False)
        elif not Address.objects.filter(user=self.request.user).exists():
            is_default = True
        serializer.save(user=self.request.user, is_default=is_default)

    def perform_update(self, serializer):
        is_default = serializer.validated_data.get("is_default", False)
        if is_default:
            Address.objects.filter(user=self.request.user).exclude(
                id=self.get_object().id
            ).update(is_default=False)
        serializer.save()


class WishlistViewSet(viewsets.ModelViewSet):
    """Customer wishlist management."""

    serializer_class = WishlistItemSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return WishlistItem.objects.select_related("product").filter(user=self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.validated_data["product"]

        existing = WishlistItem.objects.filter(user=request.user, product=product).first()
        if existing:
            existing.delete()
            return Response({"removed": True, "productId": product.id}, status=status.HTTP_200_OK)

        item = WishlistItem.objects.create(user=request.user, product=product)
        return Response(self.get_serializer(item).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="move-to-cart")
    def move_to_cart(self, request, pk=None):
        item = self.get_object()
        product = item.product
        if product.stock < 1:
            return Response(
                {"detail": "This product is currently out of stock."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        cart_item, created = CartItem.objects.get_or_create(
            user=request.user, product=product, defaults={"quantity": 1}
        )
        if not created:
            cart_item.quantity = min(product.stock, cart_item.quantity + 1)
            cart_item.save(update_fields=["quantity", "updated_at"])
        item.delete()
        return Response(CartItemSerializer(cart_item).data)


class CouponViewSet(viewsets.ModelViewSet):
    """Promo codes: O(1) cached active list, admin full management."""

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]
        return [IsAdminRole()]

    def get_serializer_class(self):
        if self.action in ["create", "update", "partial_update"]:
            return CouponCreateSerializer
        return CouponSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and (user.role == User.ROLE_ADMIN or user.is_staff):
            return Coupon.objects.all()
        return Coupon.objects.filter(is_active=True)

    def list(self, request, *args, **kwargs):
        user = request.user
        scope = "admin" if (user.is_authenticated and (user.role == User.ROLE_ADMIN or user.is_staff)) else "public"
        cache_key = f"coupons:v{get_cache_version('coupons')}:{scope}"
        cached = cache.get(cache_key)
        if cached is not None:
            return Response(cached)
        response = super().list(request, *args, **kwargs)
        cache.set(cache_key, response.data, 180)
        return response


class CartItemViewSet(viewsets.ModelViewSet):
    """Authenticated user's persistent MySQL shopping cart."""

    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return CartItem.objects.select_related("product").filter(user=self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.validated_data["product"]
        quantity = serializer.validated_data.get("quantity", 1)

        existing = (
            CartItem.objects.select_related("product")
            .filter(user=request.user, product=product)
            .first()
        )
        desired_qty = (existing.quantity + quantity) if existing else quantity
        if product.stock < desired_qty:
            return Response(
                {"detail": f"Only {product.stock} unit(s) available in stock."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if existing:
            existing.quantity = desired_qty
            existing.save(update_fields=["quantity", "updated_at"])
            return Response(self.get_serializer(existing).data, status=status.HTTP_200_OK)

        cart_item = CartItem.objects.create(
            user=request.user,
            product=product,
            quantity=quantity,
        )
        return Response(self.get_serializer(cart_item).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        qty = request.data.get("quantity")
        if qty is not None and int(qty) > instance.product.stock:
            return Response(
                {"detail": f"Only {instance.product.stock} unit(s) available in stock."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().partial_update(request, *args, **kwargs)


class OrderViewSet(viewsets.ModelViewSet):
    """Customer checkout orders, payment transactions, and batched stock lifecycle."""

    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        base = Order.objects.prefetch_related("items").select_related(
            "user", "payment_transaction"
        )
        if self.request.user.role == User.ROLE_ADMIN or self.request.user.is_staff:
            return base.all()
        return base.filter(user=self.request.user)

    def create(self, request, *args, **kwargs):
        shipping_address = (request.data.get("shipping_address") or "").strip()
        phone = (request.data.get("phone") or request.user.phone or "").strip()
        coupon_code = (request.data.get("coupon_code") or "").strip().upper()
        method, provider, payment_status = validate_and_format_payment(
            request.data.get("payment_method"),
            request.data.get("payment_details"),
        )

        if not shipping_address:
            return Response(
                {"detail": "Shipping address is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not phone:
            return Response(
                {"detail": "Contact phone number is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            cart_items = list(
                CartItem.objects.select_for_update()
                .select_related("product")
                .filter(user=request.user)
            )
            if not cart_items:
                return Response(
                    {"detail": "Your cart is empty."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            products_to_update = []
            for item in cart_items:
                if item.product.stock < item.quantity:
                    return Response(
                        {
                            "detail": (
                                f"Insufficient stock for '{item.product.title}' "
                                f"({item.product.stock} remaining)."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                item.product.stock -= item.quantity
                products_to_update.append(item.product)

            totals = calculate_order_totals(cart_items, coupon_code)
            order = Order.objects.create(
                user=request.user,
                subtotal_amount=totals["subtotal"],
                discount_amount=totals["discount"],
                tax_amount=totals["tax"],
                shipping_fee=totals["shipping"],
                total_amount=totals["total"],
                coupon_code=totals["coupon"].code if totals["coupon"] else "",
                shipping_address=shipping_address,
                phone=phone,
                payment_method=method,
                status=Order.STATUS_CONFIRMED,
            )
            OrderItem.objects.bulk_create(
                [
                    OrderItem(
                        order=order,
                        product=item.product,
                        product_title=item.product.title,
                        product_image=item.product.image,
                        unit_price=item.product.price,
                        quantity=item.quantity,
                    )
                    for item in cart_items
                ]
            )
            Product.objects.bulk_update(products_to_update, ["stock"])
            bump_cache_version("products")

            PaymentTransaction.objects.create(
                order=order,
                transaction_ref=f"TXN-CARTIFY-{uuid.uuid4().hex[:10].upper()}",
                payment_method=method,
                payment_provider=provider,
                payment_status=payment_status,
                amount=totals["total"],
                paid_at=timezone.now() if payment_status == "paid" else None,
            )
            CartItem.objects.filter(user=request.user).delete()

        order = (
            Order.objects.prefetch_related("items")
            .select_related("user", "payment_transaction")
            .get(id=order.id)
        )
        return Response(self.get_serializer(order).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        if request.user.role != User.ROLE_ADMIN and not request.user.is_staff:
            return Response(
                {"detail": "Only administrators can update order status."},
                status=status.HTTP_403_FORBIDDEN,
            )
        order = self.get_object()
        next_status = request.data.get("status")
        next_payment_status = request.data.get("payment_status")

        with transaction.atomic():
            if next_status and next_status != order.status:
                if (
                    next_status == Order.STATUS_CANCELLED
                    and order.status != Order.STATUS_CANCELLED
                ):
                    _batch_restore_stock(order.items.all())
                order.status = next_status
                order.save(update_fields=["status"])

            txn = getattr(order, "payment_transaction", None)
            if txn and next_payment_status:
                txn.payment_status = next_payment_status
                if next_payment_status == PaymentTransaction.STATUS_PAID and not txn.paid_at:
                    txn.paid_at = timezone.now()
                txn.save(update_fields=["payment_status", "paid_at"])
            elif (
                txn
                and next_status == Order.STATUS_DELIVERED
                and txn.payment_status == PaymentTransaction.STATUS_PENDING_COD
            ):
                txn.payment_status = PaymentTransaction.STATUS_PAID
                txn.paid_at = timezone.now()
                txn.save(update_fields=["payment_status", "paid_at"])

        order.refresh_from_db()
        return Response(self.get_serializer(order).data)

    @action(detail=True, methods=["post"], url_path="cancel")
    def cancel_order(self, request, pk=None):
        """Allow customer or admin to cancel a pending/confirmed order and restore stock."""
        order = self.get_object()
        if order.status not in (Order.STATUS_PENDING, Order.STATUS_CONFIRMED):
            return Response(
                {"detail": f"Orders with status '{order.status}' cannot be cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            _batch_restore_stock(order.items.all())
            order.status = Order.STATUS_CANCELLED
            order.save(update_fields=["status"])

            txn = getattr(order, "payment_transaction", None)
            if txn and txn.payment_status == PaymentTransaction.STATUS_PAID:
                txn.payment_status = PaymentTransaction.STATUS_REFUNDED
                txn.save(update_fields=["payment_status"])

        order.refresh_from_db()
        return Response(self.get_serializer(order).data)
