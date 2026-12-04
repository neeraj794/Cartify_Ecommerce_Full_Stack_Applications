import re
from decimal import Decimal, ROUND_HALF_UP

from rest_framework.exceptions import ValidationError

from .models import Coupon

FREE_SHIPPING_THRESHOLD = Decimal("50.00")
STANDARD_SHIPPING_FEE = Decimal("4.00")
TAX_RATE = Decimal("0.05")


def _round_money(value):
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def calculate_order_totals(cart_items, coupon_code=""):
    """Compute subtotal, coupon discount, tax, shipping, and grand total."""
    subtotal = sum(
        (item.product.price * Decimal(item.quantity) for item in cart_items),
        Decimal("0.00"),
    )
    subtotal = _round_money(subtotal)

    discount = Decimal("0.00")
    applied_coupon = None
    clean_code = (coupon_code or "").strip().upper()

    if clean_code:
        applied_coupon = Coupon.objects.filter(code__iexact=clean_code, is_active=True).first()
        if not applied_coupon:
            raise ValidationError({"coupon_code": "Invalid or inactive promo code."})
        if subtotal < applied_coupon.min_order_amount:
            raise ValidationError(
                {
                    "coupon_code": (
                        f"Promo code {applied_coupon.code} requires a minimum subtotal "
                        f"of ${applied_coupon.min_order_amount}."
                    )
                }
            )
        if applied_coupon.discount_type == Coupon.TYPE_PERCENT:
            discount = _round_money(subtotal * (applied_coupon.discount_value / Decimal("100")))
        else:
            discount = min(subtotal, _round_money(applied_coupon.discount_value))

    taxable = max(Decimal("0.00"), subtotal - discount)
    tax = _round_money(taxable * TAX_RATE)
    shipping = (
        Decimal("0.00")
        if subtotal == Decimal("0.00") or subtotal >= FREE_SHIPPING_THRESHOLD
        else STANDARD_SHIPPING_FEE
    )
    total = _round_money(taxable + tax + shipping)

    return {
        "subtotal": subtotal,
        "discount": discount,
        "tax": tax,
        "shipping": shipping,
        "total": total,
        "coupon": applied_coupon,
    }


def validate_and_format_payment(payment_method, payment_details):
    """Validate payment method inputs without persisting sensitive raw card data."""
    method = (payment_method or "Cash on Delivery").strip()
    details = payment_details if isinstance(payment_details, dict) else {}

    if method == "Cash on Delivery":
        note = (details.get("delivery_note") or "").strip()
        provider = f"Pay on Delivery ({note})" if note else "Pay on Delivery"
        return method, provider[:120], "pending_cod"

    if method == "Card":
        holder = (details.get("card_holder") or "").strip()
        digits = re.sub(r"\D", "", details.get("card_number") or "")
        expiry = (details.get("expiry") or "").strip()
        cvv = re.sub(r"\D", "", details.get("cvv") or "")

        if len(holder) < 2:
            raise ValidationError({"detail": "Cardholder name is required."})
        if not (13 <= len(digits) <= 19):
            raise ValidationError({"detail": "Enter a valid 13 to 19 digit card number."})
        if not re.match(r"^(0[1-9]|1[0-2])/\d{2}$", expiry):
            raise ValidationError({"detail": "Expiry must be in MM/YY format."})
        if not (3 <= len(cvv) <= 4):
            raise ValidationError({"detail": "Enter a valid 3 or 4 digit CVV."})

        network = "Visa" if digits.startswith("4") else "Mastercard" if digits.startswith("5") else "Card"
        return method, f"{network} •••• {digits[-4:]} ({holder})"[:120], "paid"

    if method == "UPI":
        upi_id = (details.get("upi_id") or "").strip()
        upi_app = (details.get("upi_app") or "UPI").strip()
        if "@" not in upi_id or len(upi_id) < 5:
            raise ValidationError({"detail": "Enter a valid UPI ID (e.g. name@okaxis)."})
        return method, f"{upi_app}: {upi_id}"[:120], "paid"

    if method == "Net Banking":
        bank_name = (details.get("bank_name") or "").strip()
        if not bank_name:
            raise ValidationError({"detail": "Please select a bank for Net Banking."})
        return method, f"{bank_name} NetBanking"[:120], "paid"

    if method == "Wallet":
        wallet_provider = (details.get("wallet_provider") or "").strip()
        wallet_phone = (details.get("wallet_phone") or "").strip()
        if not wallet_provider:
            raise ValidationError({"detail": "Please select a wallet provider."})
        provider = f"{wallet_provider} ({wallet_phone})" if wallet_phone else wallet_provider
        return method, provider[:120], "paid"

    raise ValidationError({"detail": f"Unsupported payment method: {method}."})
