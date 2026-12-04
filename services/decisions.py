"""
Martur Fompak | Yönetici Karar Onay & Denetim İzi (Audit Trail) Servisi.

Onaylanan müdahale kararlarını iş emri numarası, onaylayan rol,
finansal etki ve zaman damgası ile güvenli biçimde saklar.
"""

from __future__ import annotations

import json
import os
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List


_LOCK = threading.Lock()
_MEMORY_FALLBACK: List[Dict[str, Any]] = []


def _storage_path() -> Path:
    raw_path = os.getenv("DECISIONS_STORAGE_PATH", "data/decisions_log.json").strip()
    return Path(raw_path)


def _read_all() -> List[Dict[str, Any]]:
    path = _storage_path()
    if not path.exists():
        return list(_MEMORY_FALLBACK)
    try:
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return list(_MEMORY_FALLBACK)


def _write_all(items: List[Dict[str, Any]]) -> None:
    global _MEMORY_FALLBACK
    _MEMORY_FALLBACK = list(items)
    path = _storage_path()
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("w", encoding="utf-8") as f:
            json.dump(items, f, ensure_ascii=False, indent=2)
    except Exception:
        pass


def list_decisions(limit: int = 20) -> List[Dict[str, Any]]:
    with _LOCK:
        items = _read_all()
        return items[:limit]


def create_decision(payload: Dict[str, Any]) -> Dict[str, Any]:
    with _LOCK:
        items = _read_all()
        seq = len(items) + 1
        now_utc = datetime.now(timezone.utc)
        record = {
            "work_order_id": f"MF-WO-{now_utc.strftime('%Y%m%d')}-{seq:03d}",
            "created_at": now_utc.strftime("%Y-%m-%d %H:%M UTC"),
            "scenario_id": str(payload.get("scenario_id", "bursa_jis_a01"))[:64],
            "line_code": str(payload.get("line_code", "HAT A-01"))[:32],
            "oem_program": str(payload.get("oem_program", ""))[:96],
            "hour": int(payload.get("hour", 0)),
            "card_id": str(payload.get("card_id", ""))[:64],
            "card_title": str(payload.get("card_title", ""))[:120],
            "approver_role": str(payload.get("approver_role", "Fabrika Direktörü"))[:64],
            "note": str(payload.get("note", "")).strip()[:240],
            "expected_net_eur": int(payload.get("expected_net_eur", 0)),
            "jis_sla_score": float(payload.get("jis_sla_score", 99.0)),
            "status": "ONAYLANDI · İŞ EMRİ AKTİF",
        }
        items.insert(0, record)
        _write_all(items[:100])
        return record
