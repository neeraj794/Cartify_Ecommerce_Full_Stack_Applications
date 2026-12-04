from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import (
    Address,
    CartItem,
    Coupon,
    Order,
    OrderItem,
    PaymentTransaction,
    Product,
    Review,
    WishlistItem,
)

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=6)

    class Meta:
        model = User
        fields = [
            "id",
            "firstname",
            "surname",
            "phone",
            "email",
            "password",
            "dob",
            "place",
            "role",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_email(self, value):
        return value.strip().lower()

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        if not password:
            raise serializers.ValidationError({"password": "Password is required."})
        role = validated_data.get("role", User.ROLE_CUSTOMER)
        if role == User.ROLE_ADMIN:
            validated_data["is_staff"] = True
        return User.objects.create_user(password=password, **validated_data)


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = [
            "id",
            "label",
            "recipient_name",
            "phone",
            "street",
            "city",
            "state",
            "postal_code",
            "is_default",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class ProductSerializer(serializers.ModelSerializer):
    rating = serializers.DictField(required=False)

    class Meta:
        model = Product
        fields = [
            "id",
            "title",
            "price",
            "description",
            "category",
            "image",
            "stock",
            "rating",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["price"] = float(instance.price)
        data["rating"] = {
            "rate": float(instance.rating_rate),
            "count": int(instance.rating_count),
        }
        return data

    def _extract_rating(self, validated_data):
        rating_data = validated_data.pop("rating", None)
        if isinstance(rating_data, dict):
            if "rate" in rating_data:
                validated_data["rating_rate"] = Decimal(str(rating_data["rate"]))
            if "count" in rating_data:
                validated_data["rating_count"] = int(rating_data["count"])
        return validated_data

    def create(self, validated_data):
        self._extract_rating(validated_data)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        self._extract_rating(validated_data)
        return super().update(instance, validated_data)


class ReviewSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ["id", "product", "author_name", "rating", "comment", "created_at"]
        read_only_fields = ["id", "product", "author_name", "created_at"]

    def get_author_name(self, obj):
        name = f"{obj.user.firstname} {obj.user.surname}".strip()
        return name or obj.user.email


class WishlistItemSerializer(serializers.ModelSerializer):
    productId = serializers.PrimaryKeyRelatedField(
        source="product",
        queryset=Product.objects.all(),
    )
    product = ProductSerializer(read_only=True)

    class Meta:
        model = WishlistItem
        fields = ["id", "productId", "product", "created_at"]
        read_only_fields = ["id", "product", "created_at"]


class CartItemSerializer(serializers.ModelSerializer):
    productId = serializers.PrimaryKeyRelatedField(
        source="product",
        queryset=Product.objects.all(),
    )
    title = serializers.CharField(source="product.title", read_only=True)
    price = serializers.SerializerMethodField()
    image = serializers.URLField(source="product.image", read_only=True)
    stock = serializers.IntegerField(source="product.stock", read_only=True)
    line_total = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            "id",
            "productId",
            "title",
            "price",
            "image",
            "stock",
            "quantity",
            "line_total",
        ]
        read_only_fields = ["id", "title", "price", "image", "stock", "line_total"]

    def get_price(self, obj):
        return float(obj.product.price)

    def get_line_total(self, obj):
        return float(obj.product.price * obj.quantity)

    def validate_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError("Quantity must be at least 1.")
        return value


class CouponSerializer(serializers.ModelSerializer):
    discount_value = serializers.SerializerMethodField()
    min_order_amount = serializers.SerializerMethodField()

    class Meta:
        model = Coupon
        fields = [
            "id",
            "code",
            "description",
            "discount_type",
            "discount_value",
            "min_order_amount",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def get_discount_value(self, obj):
        return float(obj.discount_value)

    def get_min_order_amount(self, obj):
        return float(obj.min_order_amount)


class CouponCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = [
            "id",
            "code",
            "description",
            "discount_type",
            "discount_value",
            "min_order_amount",
            "is_active",
        ]

    def validate_code(self, value):
        return value.strip().upper()


class PaymentTransactionSerializer(serializers.ModelSerializer):
    amount = serializers.SerializerMethodField()

    class Meta:
        model = PaymentTransaction
        fields = [
            "transaction_ref",
            "payment_method",
            "payment_provider",
            "payment_status",
            "amount",
            "paid_at",
        ]

    def get_amount(self, obj):
        return float(obj.amount)


class OrderItemSerializer(serializers.ModelSerializer):
    unit_price = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "product_title",
            "product_image",
            "unit_price",
            "quantity",
        ]

    def get_unit_price(self, obj):
        return float(obj.unit_price)


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    payment_details = PaymentTransactionSerializer(
        source="payment_transaction", read_only=True
    )
    subtotal_amount = serializers.SerializerMethodField()
    discount_amount = serializers.SerializerMethodField()
    tax_amount = serializers.SerializerMethodField()
    shipping_fee = serializers.SerializerMethodField()
    total_amount = serializers.SerializerMethodField()
    customer_name = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id",
            "user",
            "customer_name",
            "subtotal_amount",
            "discount_amount",
            "tax_amount",
            "shipping_fee",
            "total_amount",
            "coupon_code",
            "shipping_address",
            "phone",
            "payment_method",
            "payment_details",
            "status",
            "items",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "user",
            "customer_name",
            "subtotal_amount",
            "discount_amount",
            "tax_amount",
            "shipping_fee",
            "total_amount",
            "coupon_code",
            "payment_details",
            "items",
            "created_at",
        ]

    def get_subtotal_amount(self, obj):
        return float(obj.subtotal_amount)

    def get_discount_amount(self, obj):
        return float(obj.discount_amount)

    def get_tax_amount(self, obj):
        return float(obj.tax_amount)

    def get_shipping_fee(self, obj):
        return float(obj.shipping_fee)

    def get_total_amount(self, obj):
        return float(obj.total_amount)

    def get_customer_name(self, obj):
        full_name = f"{obj.user.firstname} {obj.user.surname}".strip()
        return full_name or obj.user.email
