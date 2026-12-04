"""Thin client for the optional botutil-rs REST service.

When BOTUTIL_URL is set, pure bot utilities (invite codes, base36) are served by the Rust service.
If the service is unavailable, callers should fall back to the local Python implementation.
"""
from __future__ import annotations

import json
import os
from urllib.error import URLError
from urllib.request import urlopen
from urllib.parse import urlencode


def _base_url() -> str:
    return os.environ.get("BOTUTIL_URL", "").rstrip("/")


def available() -> bool:
    return bool(_base_url())


def _get(path: str, params: dict) -> dict | None:
    base = _base_url()
    if not base:
        return None
    url = f"{base}{path}?{urlencode(params)}"
    try:
        with urlopen(url, timeout=2) as res:
            return json.loads(res.read().decode("utf-8"))
    except (URLError, TimeoutError, OSError, ValueError, json.JSONDecodeError):
        return None


def base36(n: int) -> str | None:
    data = _get("/base36", {"n": n})
    return data["value"] if data and isinstance(data.get("value"), str) else None


def invite_code(user_id: int) -> dict | None:
    data = _get("/invite/code", {"user_id": user_id})
    if data and isinstance(data.get("code"), str) and isinstance(data.get("link"), str):
        return {"code": data["code"], "link": data["link"]}
    return None


def parse_invite(param: str) -> int | None | False:
    """Returns user_id, None when not an invite, or False when service unavailable/error."""
    data = _get("/invite/parse", {"param": param})
    if data is None:
        return False
    uid = data.get("user_id")
    if uid is None:
        return None
    return int(uid) if isinstance(uid, int) else False


def weekly_sku(iso_year: int, iso_week: int) -> str | None:
    data = _get("/catalogue/weekly_sku", {"iso_year": iso_year, "iso_week": iso_week})
    return data["sku"] if data and isinstance(data.get("sku"), str) else None


def effective_price(sku: str, stars: int, iso_year: int, iso_week: int) -> int | None:
    data = _get("/catalogue/effective_price", {"sku": sku, "stars": stars, "iso_year": iso_year, "iso_week": iso_week})
    if data and isinstance(data.get("price"), int):
        return int(data["price"])
    return None
