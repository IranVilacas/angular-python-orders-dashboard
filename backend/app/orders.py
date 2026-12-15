"""Domain rules for orders: validation, status transitions and summaries.

Money is always handled as integer cents (``unit_price_cents``) so totals
never suffer from floating-point rounding.
"""

from __future__ import annotations

from datetime import date

STATUSES = ("pending", "paid", "shipped", "delivered", "cancelled")

# Which statuses an order may move to from each status. Terminal statuses
# (delivered / cancelled) map to an empty tuple.
ALLOWED_TRANSITIONS: dict[str, tuple[str, ...]] = {
    "pending": ("paid", "cancelled"),
    "paid": ("shipped", "cancelled"),
    "shipped": ("delivered",),
    "delivered": (),
    "cancelled": (),
}

# Statuses that count as revenue in the dashboard summary.
REVENUE_STATUSES = ("paid", "shipped", "delivered")

MAX_TEXT_LENGTH = 120
MAX_QUANTITY = 999


class ValidationError(ValueError):
    """Raised when an order payload breaks a domain rule."""


def _clean_text(payload: dict, field: str) -> str:
    value = payload.get(field)
    if not isinstance(value, str) or not value.strip():
        raise ValidationError(f"'{field}' is required and must be a non-empty string")
    value = value.strip()
    if len(value) > MAX_TEXT_LENGTH:
        raise ValidationError(f"'{field}' must have at most {MAX_TEXT_LENGTH} characters")
    return value


def _clean_int(payload: dict, field: str, minimum: int, maximum: int) -> int:
    value = payload.get(field)
    # bool is a subclass of int in Python, so reject it explicitly.
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValidationError(f"'{field}' is required and must be an integer")
    if not minimum <= value <= maximum:
        raise ValidationError(f"'{field}' must be between {minimum} and {maximum}")
    return value


def validate_new_order(payload: object) -> dict:
    """Validate a create-order payload and return the cleaned fields."""
    if not isinstance(payload, dict):
        raise ValidationError("request body must be a JSON object")

    customer = _clean_text(payload, "customer")
    product = _clean_text(payload, "product")
    quantity = _clean_int(payload, "quantity", 1, MAX_QUANTITY)
    unit_price_cents = _clean_int(payload, "unit_price_cents", 1, 100_000_000)

    status = payload.get("status", "pending")
    if status not in STATUSES:
        raise ValidationError(f"'status' must be one of: {', '.join(STATUSES)}")

    created_at = payload.get("created_at") or date.today().isoformat()
    if not isinstance(created_at, str):
        raise ValidationError("'created_at' must be an ISO date string (YYYY-MM-DD)")
    try:
        date.fromisoformat(created_at)
    except ValueError:
        raise ValidationError("'created_at' must be an ISO date string (YYYY-MM-DD)") from None

    return {
        "customer": customer,
        "product": product,
        "quantity": quantity,
        "unit_price_cents": unit_price_cents,
        "status": status,
        "created_at": created_at,
    }


def validate_status_change(current_status: str, payload: object) -> str:
    """Validate a status-change payload and return the new status."""
    if not isinstance(payload, dict):
        raise ValidationError("request body must be a JSON object")
    new_status = payload.get("status")
    if new_status not in STATUSES:
        raise ValidationError(f"'status' must be one of: {', '.join(STATUSES)}")
    if new_status == current_status:
        return new_status
    if new_status not in ALLOWED_TRANSITIONS[current_status]:
        allowed = ", ".join(ALLOWED_TRANSITIONS[current_status]) or "none (final status)"
        raise ValidationError(
            f"cannot move an order from '{current_status}' to '{new_status}'; "
            f"allowed next statuses: {allowed}"
        )
    return new_status


def order_total_cents(order: dict) -> int:
    return order["quantity"] * order["unit_price_cents"]


def summarize(orders: list[dict]) -> dict:
    """Aggregate dashboard numbers from a list of orders."""
    by_status = {status: 0 for status in STATUSES}
    revenue_cents = 0
    revenue_orders = 0
    for order in orders:
        by_status[order["status"]] += 1
        if order["status"] in REVENUE_STATUSES:
            revenue_cents += order_total_cents(order)
            revenue_orders += 1
    return {
        "total_orders": len(orders),
        "revenue_cents": revenue_cents,
        "pending_orders": by_status["pending"],
        "average_ticket_cents": revenue_cents // revenue_orders if revenue_orders else 0,
        "by_status": by_status,
    }
