"""HTTP JSON API for orders, built on ``http.server`` (no dependencies).

Routes
------
GET    /health              -> {"status": "ok"}
GET    /api/orders          -> list, with ?status=&q=&sort=&order=asc|desc
POST   /api/orders          -> create (201)
GET    /api/orders/{id}     -> one order
PATCH  /api/orders/{id}     -> change status, body {"status": "paid"}
DELETE /api/orders/{id}     -> remove (204)
GET    /api/stats           -> dashboard aggregates

Errors are JSON: {"error": "message"} with 400 / 404 / 405 as appropriate.
"""

from __future__ import annotations

import json
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from .orders import STATUSES, ValidationError, summarize, validate_new_order, validate_status_change
from .repository import OrderRepository

MAX_BODY_BYTES = 64 * 1024
ORDER_PATH = re.compile(r"^/api/orders/(\d+)$")


def make_handler(repository: OrderRepository) -> type[BaseHTTPRequestHandler]:
    class OrdersHandler(BaseHTTPRequestHandler):
        server_version = "OrdersAPI/1.0"

        # -- helpers -----------------------------------------------------
        def log_message(self, format: str, *args: object) -> None:  # noqa: A002
            pass  # keep test/terminal output clean

        def _send_json(self, status: int, payload: dict | list) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(body)

        def _send_cors_headers(self) -> None:
            # Local development only: lets the Angular dev server
            # (http://localhost:4200) call the API directly if the proxy
            # is not used.
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")

        def _send_error_json(self, status: int, message: str) -> None:
            self._send_json(status, {"error": message})

        def _read_json_body(self) -> object:
            length = int(self.headers.get("Content-Length") or 0)
            if length > MAX_BODY_BYTES:
                raise ValidationError("request body is too large")
            raw = self.rfile.read(length) if length else b""
            if not raw:
                raise ValidationError("request body must be a JSON object")
            try:
                return json.loads(raw.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                raise ValidationError("request body is not valid JSON") from None

        # -- routing -----------------------------------------------------
        def do_OPTIONS(self) -> None:  # noqa: N802 (http.server naming)
            self.send_response(204)
            self._send_cors_headers()
            self.send_header("Content-Length", "0")
            self.end_headers()

        def do_GET(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)
            if parsed.path == "/health":
                self._send_json(200, {"status": "ok"})
            elif parsed.path == "/api/orders":
                self._list_orders(parse_qs(parsed.query))
            elif parsed.path == "/api/stats":
                self._send_json(200, summarize(repository.list_orders()))
            elif match := ORDER_PATH.match(parsed.path):
                order = repository.get_order(int(match.group(1)))
                if order is None:
                    self._send_error_json(404, "order not found")
                else:
                    self._send_json(200, order)
            else:
                self._send_error_json(404, "route not found")

        def do_POST(self) -> None:  # noqa: N802
            if urlparse(self.path).path != "/api/orders":
                self._send_error_json(404, "route not found")
                return
            try:
                fields = validate_new_order(self._read_json_body())
            except ValidationError as exc:
                self._send_error_json(400, str(exc))
                return
            self._send_json(201, repository.create_order(fields))

        def do_PATCH(self) -> None:  # noqa: N802
            match = ORDER_PATH.match(urlparse(self.path).path)
            if not match:
                self._send_error_json(404, "route not found")
                return
            order_id = int(match.group(1))
            order = repository.get_order(order_id)
            if order is None:
                self._send_error_json(404, "order not found")
                return
            try:
                new_status = validate_status_change(order["status"], self._read_json_body())
            except ValidationError as exc:
                self._send_error_json(400, str(exc))
                return
            self._send_json(200, repository.update_status(order_id, new_status))

        def do_DELETE(self) -> None:  # noqa: N802
            match = ORDER_PATH.match(urlparse(self.path).path)
            if not match:
                self._send_error_json(404, "route not found")
                return
            if not repository.delete_order(int(match.group(1))):
                self._send_error_json(404, "order not found")
                return
            self.send_response(204)
            self._send_cors_headers()
            self.send_header("Content-Length", "0")
            self.end_headers()

        def _list_orders(self, query: dict[str, list[str]]) -> None:
            status = query.get("status", [None])[0]
            if status is not None and status not in STATUSES:
                self._send_error_json(
                    400, f"'status' must be one of: {', '.join(STATUSES)}"
                )
                return
            orders = repository.list_orders(
                status=status,
                query=query.get("q", [None])[0],
                sort=query.get("sort", ["created_at"])[0],
                descending=query.get("order", ["asc"])[0] == "desc",
            )
            self._send_json(200, orders)

    return OrdersHandler


def create_server(host: str, port: int, db_path: str) -> ThreadingHTTPServer:
    repository = OrderRepository(db_path)
    return ThreadingHTTPServer((host, port), make_handler(repository))
