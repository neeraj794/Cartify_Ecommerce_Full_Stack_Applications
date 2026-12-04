from django.contrib.auth import get_user_model
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from .models import CartItem, Coupon, Order, PasswordResetCode, PaymentTransaction, Product

User = get_user_model()


class CartifyAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            email="admin@gmail.com",
            password="Admin@123",
        )
        self.customer = User.objects.create_user(
            email="customer@example.com",
            password="User@123",
            firstname="Test",
            surname="Customer",
            phone="9876543210",
            place="Bangalore",
            role=User.ROLE_CUSTOMER,
        )
        self.product = Product.objects.create(
            title="Test Jacket",
            price="50.00",
            description="Warm cotton jacket",
            category="men's clothing",
            image="https://example.com/jacket.png",
            rating_rate="4.5",
            rating_count=120,
            stock=10,
        )
        self.coupon = Coupon.objects.create(
            code="CARTIFY10",
            description="10% off",
            discount_type=Coupon.TYPE_PERCENT,
            discount_value="10.00",
            min_order_amount="0.00",
            is_active=True,
        )

    def test_health_endpoint(self):
        response = self.client.get("/api/health/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["database"], "mysql")

    def test_admin_and_customer_login_and_role_guard(self):
        res_bad = self.client.post(
            "/api/auth/login/",
            {"email": "customer@example.com", "password": "User@123", "portal": "admin"},
            format="json",
        )
        self.assertEqual(res_bad.status_code, status.HTTP_403_FORBIDDEN)

        res_admin = self.client.post(
            "/api/auth/login/",
            {"email": "Admin@gmail.com", "password": "Admin@123", "portal": "admin"},
            format="json",
        )
        self.assertEqual(res_admin.status_code, status.HTTP_200_OK)
        self.assertIn("token", res_admin.data)
        self.assertEqual(res_admin.data["user"]["role"], "admin")

    @override_settings(DEBUG=True)
    def test_register_profile_and_password_reset(self):
        reg = self.client.post(
            "/api/auth/register/",
            {
                "firstname": "Alice",
                "surname": "Roy",
                "phone": "9876501234",
                "email": "alice@example.com",
                "password": "Password@1",
                "dob": "2000-01-15",
                "place": "Mysore",
            },
            format="json",
        )
        self.assertEqual(reg.status_code, status.HTTP_201_CREATED)
        token = reg.data["token"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        patch_me = self.client.patch(
            "/api/auth/me/",
            {"place": "Bengaluru", "phone": "9988776655"},
            format="json",
        )
        self.assertEqual(patch_me.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_me.data["place"], "Bengaluru")
        self.client.credentials()

        forgot = self.client.post(
            "/api/auth/forgot-password/",
            {"email": "alice@example.com"},
            format="json",
        )
        self.assertEqual(forgot.status_code, status.HTTP_200_OK)
        code = forgot.data["reset_code"]
        self.assertTrue(
            PasswordResetCode.objects.filter(user__email="alice@example.com", code=code).exists()
        )

        reset = self.client.post(
            "/api/auth/reset-password/",
            {"email": "alice@example.com", "code": code, "new_password": "NewPassword@2"},
            format="json",
        )
        self.assertEqual(reset.status_code, status.HTTP_200_OK)

        login = self.client.post(
            "/api/auth/login/",
            {"email": "alice@example.com", "password": "NewPassword@2", "portal": "customer"},
            format="json",
        )
        self.assertEqual(login.status_code, status.HTTP_200_OK)

    def test_product_search_sort_reviews_and_permissions(self):
        res_list = self.client.get("/api/products/?category=men%27s%20clothing&search=Jacket&sort=price_asc")
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_list.data), 1)
        self.assertEqual(res_list.data[0]["stock"], 10)

        self.client.force_authenticate(user=self.customer)
        review_res = self.client.post(
            f"/api/products/{self.product.id}/reviews/",
            {"rating": 5, "comment": "Great fabric and fit!"},
            format="json",
        )
        self.assertEqual(review_res.status_code, status.HTTP_201_CREATED)
        self.product.refresh_from_db()
        self.assertEqual(float(self.product.rating_rate), 5.0)
        self.assertEqual(self.product.rating_count, 1)

        res_forbidden = self.client.post(
            "/api/products/",
            {
                "title": "Watch",
                "price": 25,
                "description": "Smart watch",
                "category": "electronics",
                "image": "https://example.com/watch.png",
                "stock": 20,
                "rating": {"rate": 4.0, "count": 10},
            },
            format="json",
        )
        self.assertEqual(res_forbidden.status_code, status.HTTP_403_FORBIDDEN)

    def test_coupon_card_payment_stock_deduction_and_cancel_refund(self):
        self.client.force_authenticate(user=self.customer)

        self.client.post(
            "/api/carts/",
            {"productId": self.product.id, "quantity": 2},
            format="json",
        )

        coupon_res = self.client.post(
            "/api/coupons/validate/",
            {"coupon_code": "CARTIFY10"},
            format="json",
        )
        self.assertEqual(coupon_res.status_code, status.HTTP_200_OK)
        self.assertEqual(coupon_res.data["subtotal"], 100.0)
        self.assertEqual(coupon_res.data["discount"], 10.0)
        self.assertEqual(coupon_res.data["tax"], 4.5)
        self.assertEqual(coupon_res.data["shipping"], 0.0)
        self.assertEqual(coupon_res.data["total"], 94.5)

        order_res = self.client.post(
            "/api/orders/",
            {
                "shipping_address": "12 MG Road, Bangalore",
                "phone": "9876543210",
                "coupon_code": "CARTIFY10",
                "payment_method": "Card",
                "payment_details": {
                    "card_holder": "Test Customer",
                    "card_number": "4242 4242 4242 4242",
                    "expiry": "12/29",
                    "cvv": "123",
                },
            },
            format="json",
        )
        self.assertEqual(order_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(order_res.data["total_amount"], 94.5)
        self.assertEqual(order_res.data["payment_details"]["payment_status"], "paid")
        self.assertIn("4242", order_res.data["payment_details"]["payment_provider"])

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 8)
        self.assertEqual(CartItem.objects.filter(user=self.customer).count(), 0)

        cancel_res = self.client.post(f"/api/orders/{order_res.data['id']}/cancel/")
        self.assertEqual(cancel_res.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel_res.data["status"], Order.STATUS_CANCELLED)
        self.assertEqual(
            cancel_res.data["payment_details"]["payment_status"],
            PaymentTransaction.STATUS_REFUNDED,
        )
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 10)

    def test_wishlist_addresses_and_admin_stats(self):
        self.client.force_authenticate(user=self.customer)

        wish = self.client.post(
            "/api/wishlist/",
            {"productId": self.product.id},
            format="json",
        )
        self.assertEqual(wish.status_code, status.HTTP_201_CREATED)

        move = self.client.post(f"/api/wishlist/{wish.data['id']}/move-to-cart/")
        self.assertEqual(move.status_code, status.HTTP_200_OK)
        self.assertEqual(CartItem.objects.filter(user=self.customer).count(), 1)

        addr = self.client.post(
            "/api/addresses/",
            {
                "label": "Work",
                "recipient_name": "Test Customer",
                "phone": "9876543210",
                "street": "Tech Park",
                "city": "Bangalore",
                "state": "Karnataka",
                "postal_code": "560103",
            },
            format="json",
        )
        self.assertEqual(addr.status_code, status.HTTP_201_CREATED)
        self.assertTrue(addr.data["is_default"])

        self.client.force_authenticate(user=self.admin)
        stats = self.client.get("/api/admin/stats/")
        self.assertEqual(stats.status_code, status.HTTP_200_OK)
        self.assertEqual(stats.data["total_products"], 1)
        self.assertEqual(stats.data["active_coupons"], 1)
