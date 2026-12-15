"""Unit tests for the order domain rules (no HTTP, no database)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.orders import (  # noqa: E402
    ValidationError,
    order_total_cents,
    summarize,
    validate_new_order,
    validate_status_change,
)

VALID = {
    "customer": "  Ana Souza ",
    "product": "Teclado mecânico",
    "quantity": 2,
    "unit_price_cents": 34990,
}


class ValidateNewOrderTest(unittest.TestCase):
    def test_valid_payload_is_cleaned_and_defaults_applied(self):
        fields = validate_new_order(VALID)
        self.assertEqual(fields["customer"], "Ana Souza")
        self.assertEqual(fields["status"], "pending")
        self.assertRegex(fields["created_at"], r"^\d{4}-\d{2}-\d{2}$")

    def test_missing_customer_is_rejected(self):
        with self.assertRaises(ValidationError):
            validate_new_order({**VALID, "customer": "   "})

    def test_quantity_must_be_positive_int(self):
        for bad in (0, -1, 1.5, "2", True, None):
            with self.subTest(quantity=bad), self.assertRaises(ValidationError):
                validate_new_order({**VALID, "quantity": bad})

    def test_price_must_be_positive_cents(self):
        with self.assertRaises(ValidationError):
            validate_new_order({**VALID, "unit_price_cents": 0})

    def test_unknown_status_is_rejected(self):
        with self.assertRaises(ValidationError):
            validate_new_order({**VALID, "status": "refunded"})

    def test_invalid_date_is_rejected(self):
        with self.assertRaises(ValidationError):
            validate_new_order({**VALID, "created_at": "10/12/2026"})

    def test_non_object_body_is_rejected(self):
        with self.assertRaises(ValidationError):
            validate_new_order(["not", "an", "object"])


class StatusTransitionTest(unittest.TestCase):
    def test_happy_path_transitions(self):
        self.assertEqual(validate_status_change("pending", {"status": "paid"}), "paid")
        self.assertEqual(validate_status_change("paid", {"status": "shipped"}), "shipped")
        self.assertEqual(validate_status_change("shipped", {"status": "delivered"}), "delivered")
        self.assertEqual(validate_status_change("pending", {"status": "cancelled"}), "cancelled")

    def test_skipping_steps_is_rejected(self):
        with self.assertRaises(ValidationError):
            validate_status_change("pending", {"status": "delivered"})

    def test_final_statuses_do_not_change(self):
        for final in ("delivered", "cancelled"):
            with self.subTest(status=final), self.assertRaises(ValidationError):
                validate_status_change(final, {"status": "pending"})

    def test_same_status_is_a_no_op(self):
        self.assertEqual(validate_status_change("paid", {"status": "paid"}), "paid")


class SummarizeTest(unittest.TestCase):
    ORDERS = [
        {"quantity": 2, "unit_price_cents": 1000, "status": "paid"},
        {"quantity": 1, "unit_price_cents": 3000, "status": "delivered"},
        {"quantity": 5, "unit_price_cents": 9999, "status": "pending"},
        {"quantity": 1, "unit_price_cents": 5000, "status": "cancelled"},
    ]

    def test_total_cents(self):
        self.assertEqual(order_total_cents(self.ORDERS[0]), 2000)

    def test_revenue_excludes_pending_and_cancelled(self):
        stats = summarize(self.ORDERS)
        self.assertEqual(stats["total_orders"], 4)
        self.assertEqual(stats["revenue_cents"], 5000)
        self.assertEqual(stats["pending_orders"], 1)
        self.assertEqual(stats["average_ticket_cents"], 2500)
        self.assertEqual(stats["by_status"]["cancelled"], 1)

    def test_empty_list(self):
        stats = summarize([])
        self.assertEqual(stats["total_orders"], 0)
        self.assertEqual(stats["average_ticket_cents"], 0)


if __name__ == "__main__":
    unittest.main()
