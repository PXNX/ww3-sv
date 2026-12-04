"""Unit tests for botutil Python client and Rust-mirrored pure logic."""
from datetime import datetime, timezone

import pytest

from ww3bot import botutil_client, catalogue, referrals


def test_invite_code_local_fallback(monkeypatch):
    monkeypatch.setenv("BOTUTIL_URL", "http://127.0.0.1:9")
    assert referrals.invite_code(123456789) == "r21i3v9"
    assert referrals.invite_link(123456789).endswith("?start=r21i3v9")


def test_parse_invite_local_fallback(monkeypatch):
    monkeypatch.setenv("BOTUTIL_URL", "http://127.0.0.1:9")
    assert referrals.parse_invite("r21i3v9") == 123456789
    assert referrals.parse_invite("bad") is None
    assert referrals.parse_invite("") is None


def test_weekly_sku_fallback(monkeypatch):
    monkeypatch.setenv("BOTUTIL_URL", "http://127.0.0.1:9")
    now = datetime(2026, 1, 1, tzinfo=timezone.utc)
    sku = catalogue.weekly_sku(now)
    assert sku in catalogue.LOOK_SKUS


def test_effective_price_fallback(monkeypatch):
    monkeypatch.setenv("BOTUTIL_URL", "http://127.0.0.1:9")
    now = datetime(2026, 1, 1, tzinfo=timezone.utc)
    sku = catalogue.weekly_sku(now)
    item = {"sku": sku, "stars": 50}
    assert catalogue.effective_price(item, now) == 35
    assert catalogue.effective_price({"sku": "revive_1", "stars": 25}, now) == 25


def test_botutil_client_unavailable_returns_none(monkeypatch):
    monkeypatch.delenv("BOTUTIL_URL", raising=False)
    assert botutil_client.available() is False
    assert botutil_client.base36(10) is None
    assert botutil_client.parse_invite("r5") is False
