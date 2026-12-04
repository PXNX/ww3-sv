"""E2E tests for the botutil-rs REST service and the Python client fallback."""
from __future__ import annotations

import os
import socket
import subprocess
import time
import urllib.request
from pathlib import Path

import pytest

from ww3bot import botutil_client, catalogue, referrals

ROOT = Path(__file__).resolve().parents[2]
BIN = ROOT / "services" / "botutil-rs" / "target" / "debug" / "botutil-rs"


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture()
def botutil_service(monkeypatch):
    if not BIN.exists():
        pytest.skip("botutil-rs binary not built")
    port = _free_port()
    env = {**os.environ, "PORT": str(port)}
    proc = subprocess.Popen([str(BIN)], env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    url = f"http://127.0.0.1:{port}"
    for _ in range(100):
        try:
            with urllib.request.urlopen(f"{url}/health", timeout=0.2) as res:
                if res.status == 200:
                    break
        except Exception:
            time.sleep(0.05)
    else:
        proc.terminate()
        proc.wait(timeout=5)
        pytest.fail("botutil-rs did not start")
    monkeypatch.setenv("BOTUTIL_URL", url)
    yield url
    proc.terminate()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()


def test_invite_code_round_trip_via_rust(botutil_service):
    assert referrals.invite_code(123456789) == "r21i3v9"
    assert referrals.invite_link(5) == "https://t.me/game_ww3_bot?start=r5"
    assert referrals.parse_invite("r21i3v9") == 123456789
    assert referrals.parse_invite("nope") is None


def test_catalogue_via_rust(botutil_service):
    sku = catalogue.weekly_sku()
    assert sku in catalogue.LOOK_SKUS
    item = catalogue.product(sku)
    assert item is not None
    price = catalogue.effective_price(item)
    assert price == max(1, round(item["stars"] * (1 - catalogue.WEEKLY_DISCOUNT)))


def test_client_falls_back_when_service_missing(monkeypatch):
    monkeypatch.setenv("BOTUTIL_URL", "http://127.0.0.1:9")
    assert referrals.invite_code(5) == "r5"
    assert referrals.parse_invite("r5") == 5
    assert referrals.parse_invite("bad") is None
