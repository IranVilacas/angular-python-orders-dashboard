"""Integration tests: real HTTP server + temporary SQLite database."""

import json
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.server import create_server  # noqa: E402


class ApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._tmp = tempfile.TemporaryDirectory()
        db_path = str(Path(cls._tmp.name) / "orders-test.db")
        cls.server = create_server("127.0.0.1", 0, db_path)  # port 0 = free port
        cls.base = f"http://127.0.0.1:{cls.server.server_address[1]}"
        cls._thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls._thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls._tmp.cleanup()

    def request(self, method, path, payload=None, raw_body=None):
        data = raw_body
        headers = {}
        if payload is not None:
            data = json.dumps(payload).encode("utf-8")
            headers["Content-Type"] = "application/json"
        req = urllib.request.Request(
            self.base + path, data=data, headers=headers, method=method
        )
        try:
            with urllib.request.urlopen(req) as response:
                body = response.read()
                return response.status, json.loads(body) if body else None
        except urllib.error.HTTPError as error:
            body = error.read()
            return error.code, json.loads(body) if body else None

    def test_health(self):
        status, body = self.request("GET", "/health")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"status": "ok"})

    def test_sample_orders_are_seeded_and_filterable(self):
        status, orders = self.request("GET", "/api/orders")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(len(orders), 6)
        self.assertIn("total_cents", orders[0])

        status, paid = self.request("GET", "/api/orders?status=paid")
        self.assertEqual(status, 200)
        self.assertTrue(paid)
        self.assertTrue(all(order["status"] == "paid" for order in paid))

        status, found = self.request("GET", "/api/orders?q=teclado")
        self.assertEqual(status, 200)
        self.assertTrue(any("Teclado" in order["product"] for order in found))

    def test_invalid_status_filter_is_400(self):
        status, body = self.request("GET", "/api/orders?status=nope")
        self.assertEqual(status, 400)
        self.assertIn("error", body)

    def test_create_read_update_delete_cycle(self):
        status, created = self.request(
            "POST",
            "/api/orders",
            {
                "customer": "Teste da Silva",
                "product": "Livro de Angular",
                "quantity": 2,
                "unit_price_cents": 8990,
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(created["total_cents"], 17980)
        self.assertEqual(created["status"], "pending")
        order_id = created["id"]

        status, fetched = self.request("GET", f"/api/orders/{order_id}")
        self.assertEqual(status, 200)
        self.assertEqual(fetched["customer"], "Teste da Silva")

        status, updated = self.request(
            "PATCH", f"/api/orders/{order_id}", {"status": "paid"}
        )
        self.assertEqual(status, 200)
        self.assertEqual(updated["status"], "paid")

        # paid -> delivered skips "shipped", so it must be rejected.
        status, body = self.request(
            "PATCH", f"/api/orders/{order_id}", {"status": "delivered"}
        )
        self.assertEqual(status, 400)
        self.assertIn("error", body)

        status, _ = self.request("DELETE", f"/api/orders/{order_id}")
        self.assertEqual(status, 204)

        status, _ = self.request("GET", f"/api/orders/{order_id}")
        self.assertEqual(status, 404)

    def test_create_with_invalid_payload_is_400(self):
        status, body = self.request(
            "POST", "/api/orders", {"customer": "", "product": "X", "quantity": 1,
                                    "unit_price_cents": 100}
        )
        self.assertEqual(status, 400)
        self.assertIn("customer", body["error"])

    def test_malformed_json_is_400(self):
        status, body = self.request("POST", "/api/orders", raw_body=b"{not json")
        self.assertEqual(status, 400)
        self.assertIn("error", body)

    def test_stats_shape(self):
        status, stats = self.request("GET", "/api/stats")
        self.assertEqual(status, 200)
        for key in ("total_orders", "revenue_cents", "pending_orders",
                    "average_ticket_cents", "by_status"):
            self.assertIn(key, stats)

    def test_unknown_route_is_404(self):
        status, _ = self.request("GET", "/api/unknown")
        self.assertEqual(status, 404)


if __name__ == "__main__":
    unittest.main()
