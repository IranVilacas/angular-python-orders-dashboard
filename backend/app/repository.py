"""SQLite persistence for orders (standard library ``sqlite3`` only)."""

from __future__ import annotations

import sqlite3
import threading
from pathlib import Path

from .orders import order_total_cents

SORTABLE_COLUMNS = ("created_at", "customer", "quantity", "unit_price_cents", "status")

# Fictitious sample rows, inserted only when the table is empty so the
# dashboard has something to show on first run.
SAMPLE_ORDERS = [
    ("Ana Souza", "Teclado mecânico", 1, 34990, "delivered", "2026-12-01"),
    ("Bruno Lima", "Mouse sem fio", 2, 12990, "shipped", "2026-12-03"),
    ("Carla Mendes", "Monitor 24\"", 1, 89900, "paid", "2026-12-05"),
    ("Diego Rocha", "Cadeira ergonômica", 1, 119900, "pending", "2026-12-08"),
    ("Elisa Prado", "Headset USB", 3, 19990, "paid", "2026-12-10"),
    ("Felipe Alves", "Webcam Full HD", 1, 24990, "cancelled", "2026-12-11"),
]


class OrderRepository:
    def __init__(self, db_path: str | Path) -> None:
        self._db_path = str(db_path)
        self._lock = threading.Lock()
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema(self) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS orders (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    customer TEXT NOT NULL,
                    product TEXT NOT NULL,
                    quantity INTEGER NOT NULL CHECK (quantity >= 1),
                    unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 1),
                    status TEXT NOT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )
            count = conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
            if count == 0:
                conn.executemany(
                    "INSERT INTO orders"
                    " (customer, product, quantity, unit_price_cents, status, created_at)"
                    " VALUES (?, ?, ?, ?, ?, ?)",
                    SAMPLE_ORDERS,
                )

    @staticmethod
    def _to_dict(row: sqlite3.Row) -> dict:
        order = dict(row)
        order["total_cents"] = order_total_cents(order)
        return order

    def list_orders(
        self,
        status: str | None = None,
        query: str | None = None,
        sort: str = "created_at",
        descending: bool = False,
    ) -> list[dict]:
        if sort not in SORTABLE_COLUMNS:
            sort = "created_at"
        clauses: list[str] = []
        params: list[object] = []
        if status:
            clauses.append("status = ?")
            params.append(status)
        if query:
            clauses.append("(customer LIKE ? OR product LIKE ?)")
            like = f"%{query}%"
            params.extend([like, like])
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        direction = "DESC" if descending else "ASC"
        sql = f"SELECT * FROM orders {where} ORDER BY {sort} {direction}, id {direction}"
        with self._lock, self._connect() as conn:
            rows = conn.execute(sql, params).fetchall()
        return [self._to_dict(row) for row in rows]

    def get_order(self, order_id: int) -> dict | None:
        with self._lock, self._connect() as conn:
            row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
        return self._to_dict(row) if row else None

    def create_order(self, fields: dict) -> dict:
        with self._lock, self._connect() as conn:
            cursor = conn.execute(
                "INSERT INTO orders"
                " (customer, product, quantity, unit_price_cents, status, created_at)"
                " VALUES (?, ?, ?, ?, ?, ?)",
                (
                    fields["customer"],
                    fields["product"],
                    fields["quantity"],
                    fields["unit_price_cents"],
                    fields["status"],
                    fields["created_at"],
                ),
            )
            order_id = cursor.lastrowid
        created = self.get_order(order_id)
        assert created is not None  # just inserted
        return created

    def update_status(self, order_id: int, status: str) -> dict | None:
        with self._lock, self._connect() as conn:
            cursor = conn.execute(
                "UPDATE orders SET status = ? WHERE id = ?", (status, order_id)
            )
            if cursor.rowcount == 0:
                return None
        return self.get_order(order_id)

    def delete_order(self, order_id: int) -> bool:
        with self._lock, self._connect() as conn:
            cursor = conn.execute("DELETE FROM orders WHERE id = ?", (order_id,))
            return cursor.rowcount > 0
