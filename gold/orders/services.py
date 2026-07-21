"""Order stock helpers — size-aware, atomic, oversell-safe.

Stock is deducted only when an order is actually paid (see
``payments.services.verify_payment``), never at add-to-cart or order creation.
"""
import logging

from django.db import transaction

from products.models import Product, ProductSizeInventory

logger = logging.getLogger("goldshop")


class InsufficientStock(Exception):
    """Raised when an item cannot be fulfilled from current stock."""


def check_item_availability(product: Product, size: str, quantity: int) -> None:
    """Validate availability without mutating anything (used at order creation).

    Raises :class:`InsufficientStock` when the requested quantity can't be met.
    """
    if product.requires_size:
        if not size:
            raise InsufficientStock(f"برای «{product.name}» باید سایز انتخاب شود")
        row = product.size_inventory.filter(size=size).first()
        if row is None or row.stock_quantity < quantity:
            raise InsufficientStock(f"موجودی سایز انتخاب‌شده «{product.name}» کافی نیست")
    else:
        if product.stock < quantity:
            raise InsufficientStock(f"موجودی «{product.name}» کافی نیست")


@transaction.atomic
def deduct_order_stock(order) -> None:
    """Atomically deduct stock for every item in a paid order.

    Rows are locked with ``select_for_update`` so concurrent checkouts of the
    same size can't oversell — the second transaction blocks until the first
    commits, then re-reads the now-lower stock. Idempotency is the caller's
    responsibility (only call once per order, on successful payment).

    Raises :class:`InsufficientStock` if any item can no longer be fulfilled;
    the surrounding ``atomic`` block then rolls back all deductions.
    """
    for item in order.items.select_related("product__category"):
        product = item.product
        if product.requires_size and item.size:
            # Lock the exact (product, size) stock row before reading/writing.
            row = (
                ProductSizeInventory.objects
                .select_for_update()
                .filter(product=product, size=item.size)
                .first()
            )
            if row is None or row.stock_quantity < item.quantity:
                raise InsufficientStock(
                    f"موجودی سایز «{item.size}» از «{product.name}» کافی نیست",
                )
            row.stock_quantity -= item.quantity
            row.save(update_fields=["stock_quantity"])
        else:
            # Non-variant product: lock and deduct the flat stock field.
            locked = Product.objects.select_for_update().get(pk=product.pk)
            if locked.stock < item.quantity:
                raise InsufficientStock(f"موجودی «{product.name}» کافی نیست")
            locked.stock -= item.quantity
            locked.save(update_fields=["stock"])

    logger.info("[stock] deducted for paid order #%s", order.pk)
