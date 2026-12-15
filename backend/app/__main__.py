"""Run the orders API:  python3 -m app [--host 127.0.0.1] [--port 8000] [--db orders.db]"""

from __future__ import annotations

import argparse
import os

from .server import create_server


def main() -> None:
    parser = argparse.ArgumentParser(description="Orders API (Python stdlib + SQLite)")
    parser.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8000")))
    parser.add_argument("--db", default=os.environ.get("ORDERS_DB", "orders.db"))
    args = parser.parse_args()

    server = create_server(args.host, args.port, args.db)
    print(f"Orders API listening on http://{args.host}:{args.port} (db: {args.db})")
    print("Try: GET /health · GET /api/orders · GET /api/stats")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
