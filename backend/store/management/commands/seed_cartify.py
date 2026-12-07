import json
from decimal import Decimal
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from store.models import Address, CartItem, Coupon, Product

User = get_user_model()


class Command(BaseCommand):
    help = "Seed initial Cartify admin, customer users, products, coupons, addresses, and sample cart items."

    def add_arguments(self, parser):
        parser.add_argument(
            "--data-file",
            type=str,
            default="",
            help="Optional path to appdata.json (defaults to frontend appdata.json or bundled seed_data.json)",
        )
        parser.add_argument(
            "--if-empty",
            action="store_true",
            help="Skip seeding if products and default admin already exist",
        )

    def _resolve_data_path(self, explicit_path):
        if explicit_path:
            return Path(explicit_path)
        frontend_data = (
            Path(__file__).resolve().parents[4]
            / "frontend"
            / "src"
            / "jsondata"
            / "appdata.json"
        )
        if frontend_data.exists():
            return frontend_data
        return Path(__file__).resolve().parents[2] / "seed_data.json"

    def handle(self, *args, **options):
        if (
            options["if_empty"]
            and Product.objects.exists()
            and User.objects.filter(role=User.ROLE_ADMIN).exists()
        ):
            self.stdout.write(
                self.style.SUCCESS("Database already seeded; skipping (--if-empty).")
            )
            return

        data_path = self._resolve_data_path(options["data_file"])
        if not data_path.exists():
            self.stderr.write(self.style.ERROR(f"Seed file not found: {data_path}"))
            return

        with data_path.open("r", encoding="utf-8") as fh:
            payload = json.load(fh)

        admin_email = "admin@gmail.com"
        admin_user, created = User.objects.get_or_create(
            email=admin_email,
            defaults={
                "firstname": "Cartify",
                "surname": "Admin",
                "role": User.ROLE_ADMIN,
                "is_staff": True,
                "is_superuser": True,
                "place": "HQ",
            },
        )
        if created:
            admin_user.set_password("Admin@123")
            admin_user.save()
            self.stdout.write(self.style.SUCCESS("Created default admin: Admin@gmail.com"))

        legacy_product_map = {}
        created_products = 0
        for item in payload.get("products", []):
            title = item["title"].strip()
            rating = item.get("rating") or {}
            product, was_created = Product.objects.get_or_create(
                title=title,
                defaults={
                    "price": Decimal(str(item["price"])),
                    "description": item["description"],
                    "category": item["category"],
                    "image": item["image"],
                    "rating_rate": Decimal(str(rating.get("rate", 0))),
                    "rating_count": int(rating.get("count", 0)),
                    "stock": max(15, min(60, int(rating.get("count", 25)) // 5 or 25)),
                },
            )
            legacy_product_map[str(item.get("id"))] = product
            if was_created:
                created_products += 1

        self.stdout.write(self.style.SUCCESS(f"Products ready ({created_products} newly seeded)."))

        first_customer = None
        created_users = 0
        for item in payload.get("users", []):
            email = item["email"].strip().lower()
            user, was_created = User.objects.get_or_create(
                email=email,
                defaults={
                    "firstname": item.get("firstname", "").strip(),
                    "surname": item.get("surname", "").strip(),
                    "phone": item.get("phone", "").strip(),
                    "dob": item.get("dob") or None,
                    "place": item.get("place", "").strip(),
                    "role": User.ROLE_CUSTOMER,
                },
            )
            if was_created:
                user.set_password(item.get("password") or "Cartify@123")
                user.save()
                created_users += 1
            if first_customer is None:
                first_customer = user

        self.stdout.write(self.style.SUCCESS(f"Customers ready ({created_users} newly seeded)."))

        if first_customer and not Address.objects.filter(user=first_customer).exists():
            Address.objects.create(
                user=first_customer,
                label="Home",
                recipient_name=f"{first_customer.firstname} {first_customer.surname}".strip(),
                phone=first_customer.phone or "9876543210",
                street="12 MG Road, Indiranagar",
                city=first_customer.place or "Bangalore",
                state="Karnataka",
                postal_code="560038",
                is_default=True,
            )

        if first_customer and not CartItem.objects.filter(user=first_customer).exists():
            seeded_cart = 0
            for cart_entry in payload.get("carts", []):
                product = legacy_product_map.get(str(cart_entry.get("productId")))
                if product:
                    CartItem.objects.get_or_create(
                        user=first_customer,
                        product=product,
                        defaults={"quantity": int(cart_entry.get("quantity", 1))},
                    )
                    seeded_cart += 1
            self.stdout.write(
                self.style.SUCCESS(
                    f"Seeded {seeded_cart} cart item(s) for {first_customer.email}."
                )
            )

        default_coupons = [
            {
                "code": "CARTIFY10",
                "description": "10% off on every order",
                "discount_type": Coupon.TYPE_PERCENT,
                "discount_value": Decimal("10.00"),
                "min_order_amount": Decimal("0.00"),
            },
            {
                "code": "WELCOME15",
                "description": "15% off on orders above $20",
                "discount_type": Coupon.TYPE_PERCENT,
                "discount_value": Decimal("15.00"),
                "min_order_amount": Decimal("20.00"),
            },
            {
                "code": "FLAT5",
                "description": "Flat $5 off on orders above $30",
                "discount_type": Coupon.TYPE_FIXED,
                "discount_value": Decimal("5.00"),
                "min_order_amount": Decimal("30.00"),
            },
        ]
        created_coupons = 0
        for coupon_data in default_coupons:
            _, c_created = Coupon.objects.get_or_create(
                code=coupon_data["code"],
                defaults=coupon_data,
            )
            if c_created:
                created_coupons += 1
        self.stdout.write(self.style.SUCCESS(f"Coupons ready ({created_coupons} newly seeded)."))
