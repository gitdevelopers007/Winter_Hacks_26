"""SQLite offline edge spool buffering alerts during rural network outages."""

from __future__ import annotations

import json
import sqlite3
import threading
from pathlib import Path
from typing import Any


class OfflineEventSpool:
    """Thread-safe local SQLite outbox preventing event loss during shed internet outages."""

    def __init__(self, db_path: Path | str = ":memory:") -> None:
        self._lock = threading.Lock()
        self._conn = sqlite3.connect(str(db_path), check_same_thread=False)
        self._conn.execute(
            """
            CREATE TABLE IF NOT EXISTS pending_events (
                idempotency_key TEXT PRIMARY KEY,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        self._conn.commit()

    def enqueue(self, idempotency_key: str, payload: dict[str, Any], created_at: str) -> bool:
        """Insert event once (idempotent). Returns True if newly queued, False if duplicate."""
        with self._lock:
            cur = self._conn.execute(
                "INSERT OR IGNORE INTO pending_events (idempotency_key, payload_json, created_at) VALUES (?, ?, ?)",
                (idempotency_key, json.dumps(payload), created_at),
            )
            self._conn.commit()
            return cur.rowcount == 1

    def list_pending(self) -> list[tuple[str, dict[str, Any]]]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT idempotency_key, payload_json FROM pending_events ORDER BY created_at ASC"
            ).fetchall()
        return [(key, json.loads(raw)) for key, raw in rows]

    def count(self) -> int:
        with self._lock:
            row = self._conn.execute("SELECT COUNT(*) FROM pending_events").fetchone()
        return int(row[0]) if row else 0

    def ack(self, idempotency_key: str) -> None:
        with self._lock:
            self._conn.execute("DELETE FROM pending_events WHERE idempotency_key = ?", (idempotency_key,))
            self._conn.commit()

    def close(self) -> None:
        with self._lock:
            self._conn.close()
