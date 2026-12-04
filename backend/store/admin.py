from django.contrib import admin

from .models import (
    Address,
    CartItem,
    Coupon,
    Order,
    OrderItem,
    PaymentTransaction,
    Product,
    Review,
    User,
    WishlistItem,
)

admin.site.register(User)
admin.site.register(Address)
admin.site.register(Product)
admin.site.register(Review)
admin.site.register(WishlistItem)
admin.site.register(CartItem)
admin.site.register(Coupon)
admin.site.register(Order)
admin.site.register(OrderItem)
admin.site.register(PaymentTransaction)
