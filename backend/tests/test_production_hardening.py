"""Tests for public-deployment security & production hardening:
- SSRF URL validation (blocking loopback, private, metadata, userinfo, non-http)
- Windows & POSIX screenshot path traversal protection
- Per-IP sliding-window rate limiting
- Startup recovery of interrupted sessions
- Unified FastAPI SPA + API static serving & security headers
"""
import socket
from pathlib import Path
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.app.analysis.friction import detect_friction
from backend.app.db import get_db, init_db, now_iso, recover_interrupted_sessions
from backend.app.main import app, mount_frontend
from backend.app.providers.mock import MockProvider
from backend.app.security import (
    SlidingWindowRateLimiter,
    detect_bot_protection,
    safe_screenshot_path,
    validate_target_url,
)


def test_ssrf_blocks_loopback_private_metadata_and_credentials():
    blocked = [
        "http://127.0.0.1:8000/api/health",
        "http://localhost:8000/",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.1/admin",
        "http://172.16.0.5/",
        "http://192.168.1.10/",
        "http://[::1]:8000/",
        "http://metadata.google.internal/computeMetadata/v1/",
        "http://internal-service:6379/",
        "https://user:pass@example.com/",
        "file:///etc/passwd",
        "javascript:alert(1)",
    ]
    for url in blocked:
        ok, reason = validate_target_url(url, allow_private=False)
        assert not ok, f"Expected SSRF block for {url}"
        assert reason


def test_ssrf_blocks_dns_rebinding_to_private_ip():
    fake_addrinfo = [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", 80))]
    with patch("backend.app.security.socket.getaddrinfo", return_value=fake_addrinfo):
        ok, reason = validate_target_url("https://rebind.example.com/", allow_private=False)
    assert not ok
    assert reason and "private" in reason.lower()


def test_ssrf_allows_bundled_demo_url_even_when_localhost():
    demo = "http://localhost:8000/api/demo-site/"
    ok, reason = validate_target_url(demo, allow_private=False, allowed_exact_urls=(demo,))
    assert ok
    assert reason is None


def test_ssrf_allows_public_domain_even_when_dns_offline():
    with patch("backend.app.security.socket.getaddrinfo", side_effect=socket.gaierror("offline")):
        ok, _ = validate_target_url("https://example.com/pricing", allow_private=False)
    assert ok


def test_safe_screenshot_path_blocks_traversal_and_drive_paths(tmp_path: Path):
    assert safe_screenshot_path(tmp_path, "abc_load.png") == tmp_path.resolve() / "abc_load.png"
    assert safe_screenshot_path(tmp_path, "../secret.png") is None
    assert safe_screenshot_path(tmp_path, "..\\secret.png") is None
    assert safe_screenshot_path(tmp_path, "C:\\Windows\\win.ini") is None
    assert safe_screenshot_path(tmp_path, "/etc/passwd") is None
    assert safe_screenshot_path(tmp_path, "sub/file.png") is None


def test_sliding_window_rate_limiter_enforces_and_resets():
    limiter = SlidingWindowRateLimiter()
    assert limiter.check("1.2.3.4", limit=2, window_seconds=60) == (True, 0)
    assert limiter.check("1.2.3.4", limit=2, window_seconds=60) == (True, 0)
    allowed, retry = limiter.check("1.2.3.4", limit=2, window_seconds=60)
    assert not allowed
    assert retry >= 1
    assert limiter.check("5.6.7.8", limit=2, window_seconds=60) == (True, 0)


def test_recover_interrupted_sessions_marks_stale_runs_failed():
    init_db()
    sid = "stale_test_01"
    db = get_db()
    db.execute("DELETE FROM sessions WHERE id=?", (sid,))
    db.execute(
        "INSERT INTO sessions (id,url,task,persona,status,started_at,provider) VALUES (?,?,?,?,?,?,?)",
        (sid, "https://example.com", "Check flow", "beginner", "running", now_iso(), "mock"),
    )
    db.commit()
    try:
        recovered = recover_interrupted_sessions()
        assert recovered >= 1
        row = db.execute("SELECT status, error FROM sessions WHERE id=?", (sid,)).fetchone()
        assert row is not None
        assert row["status"] == "failed"
        assert "restarted" in (row["error"] or "").lower() or "restart" in (row["error"] or "").lower()
    finally:
        db.execute("DELETE FROM sessions WHERE id=?", (sid,))
        db.commit()


def test_security_headers_present_on_health():
    client = TestClient(app)
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.headers.get("x-content-type-options") == "nosniff"
    assert resp.headers.get("x-frame-options") == "SAMEORIGIN"
    assert resp.headers.get("referrer-policy") == "strict-origin-when-cross-origin"


def test_unified_spa_serving_handles_routes_assets_and_api_404(tmp_path: Path):
    dist = tmp_path / "dist"
    assets = dist / "assets"
    assets.mkdir(parents=True)
    (dist / "index.html").write_text("<html><body>UX_AUTOPSY_SPA</body></html>", encoding="utf-8")
    (assets / "app.js").write_text("console.log('ok');", encoding="utf-8")

    test_app = FastAPI()

    @test_app.get("/api/ping")
    def ping():
        return {"pong": True}

    mount_frontend(test_app, dist)
    client = TestClient(test_app)

    assert client.get("/api/ping").json() == {"pong": True}
    assert client.get("/api/nonexistent").status_code == 404
    assert "UX_AUTOPSY_SPA" in client.get("/").text
    assert "UX_AUTOPSY_SPA" in client.get("/sessions/abc123").text
    assert client.get("/assets/app.js").status_code == 200


def test_bot_protection_detector_identifies_interstitials_without_false_positives():
    cf_block = detect_bot_protection({
        "title": "Attention Required! | Cloudflare",
        "text_sample": "Sorry, you have been blocked. You are unable to access bookmyshow.com",
        "elements": [{"id": "link_01", "kind": "link", "text": "Cloudflare"}],
    })
    assert cf_block is not None
    assert "Cloudflare" in cf_block

    challenge = detect_bot_protection({
        "title": "Just a moment...",
        "text_sample": "Checking your browser... Verify you are human. Cloudflare Ray ID: abc123",
        "elements": [],
    })
    assert challenge is not None
    assert "anti-bot" in challenge.lower()

    akamai = detect_bot_protection({
        "title": "Access Denied",
        "text_sample": "You don't have permission to access this resource. Reference #18.abc",
        "elements": [],
    })
    assert akamai is not None

    normal_store = detect_bot_protection({
        "title": "PixelMart Electronics Store",
        "text_sample": "Shop laptops under $800. Protected by Cloudflare CDN. Add to cart.",
        "elements": [{"id": f"link_{i:02d}", "kind": "link", "text": f"Item {i}"} for i in range(12)],
    })
    assert normal_store is None


def test_access_blocked_friction_and_autopsy_report():
    events = [
        {"event_type": "PAGE_VIEW", "url": "https://in.bookmyshow.com/", "ts_ms": 400},
        {
            "event_type": "TASK_FAILURE",
            "url": "https://in.bookmyshow.com/",
            "element_text": "Attention Required! | Cloudflare",
            "reason": "Target site blocked automated Chromium access via Cloudflare anti-bot protection.",
            "ts_ms": 500,
        },
    ]
    summary = {
        "completed": False,
        "abandoned": False,
        "actions_count": 0,
        "pages_visited": 1,
        "blocked_by_target": True,
        "persona_display": "Budget Shopper",
    }
    fps, _ = detect_friction(events, summary)
    assert len(fps) == 1
    assert fps[0]["signal"] == "access_blocked"
    assert "security gate" in fps[0]["title"].lower()

    autopsy = MockProvider().autopsy(summary, fps, {"ux_score": 52.6})
    assert "headless Chromium" in autopsy["executive_summary"]
    assert "WAF/anti-bot protection" in autopsy["root_causes"][0]["possible_cause"]
