"""Security & public-exposure hardening utilities: SSRF protection, path safety, and rate limiting."""
import ipaddress
import socket
import threading
import time
from collections import defaultdict, deque
from pathlib import Path
from urllib.parse import urlsplit

_BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "metadata.google.internal",
    "metadata.goog",
    "instance-data",
}

_BLOCKED_SUFFIXES = (
    ".localhost",
    ".local",
    ".internal",
    ".home.arpa",
)


def _is_global_ip(ip_str: str) -> bool:
    try:
        ip = ipaddress.ip_address(ip_str)
    except ValueError:
        return False
    # `is_global` is False for loopback, private (RFC1918/ULA), link-local
    # (169.254.0.0/16 cloud metadata, fe80::/10), unspecified (0.0.0.0/::),
    # multicast, and reserved ranges.
    return bool(ip.is_global and not ip.is_multicast and not ip.is_unspecified)


def validate_target_url(
    url: str,
    *,
    allow_private: bool = False,
    allowed_exact_urls: tuple[str, ...] = (),
) -> tuple[bool, str | None]:
    """Validate that a user-supplied URL is a safe public HTTP(S) target.

    Exact matches in `allowed_exact_urls` (such as the app's own bundled demo
    store) are always permitted. Other URLs must be http/https with a valid
    hostname, no credentials/userinfo, and — unless `allow_private=True` — must
    not target loopback, private, link-local, or cloud-metadata addresses.
    """
    raw = (url or "").strip()
    if not raw or len(raw) > 2048:
        return False, "Please enter a valid http(s) URL (max 2048 characters)."

    if any(ch.isspace() for ch in raw):
        return False, "URL must not contain whitespace."

    if raw in allowed_exact_urls:
        return True, None

    try:
        parsed = urlsplit(raw)
    except ValueError:
        return False, "Please enter a valid http(s) URL."

    if parsed.scheme.lower() not in ("http", "https"):
        return False, "URL must begin with http:// or https://"

    if parsed.username is not None or parsed.password is not None:
        return False, "URLs with embedded credentials are not permitted."

    host = (parsed.hostname or "").strip().lower().rstrip(".")
    if not host:
        return False, "URL must include a valid hostname."

    if allow_private:
        return True, None

    if host in _BLOCKED_HOSTNAMES or any(host.endswith(suf) for suf in _BLOCKED_SUFFIXES):
        return False, "Localhost and internal hostnames are not permitted."

    # Check literal IPv4 / IPv6 addresses first
    try:
        ipaddress.ip_address(host)
        is_literal_ip = True
    except ValueError:
        is_literal_ip = False

    if is_literal_ip:
        if not _is_global_ip(host):
            return False, "Private, loopback, and link-local IP addresses are not permitted."
        return True, None

    # Require at least a domain label + TLD for non-IP hosts (rejects single-label
    # internal service names like `http://redis:6379` or `http://metadata`).
    if "." not in host:
        return False, "Please enter a valid public domain name."

    # Resolve DNS when available and reject if any resolved address is non-global.
    # If offline / no DNS in an isolated unit-test sandbox, socket.gaierror falls
    # through cleanly while literal/internal host checks above remain enforced.
    try:
        port = parsed.port or (443 if parsed.scheme.lower() == "https" else 80)
        infos = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
        resolved_ips = {
            info[4][0].split("%")[0]
            for info in infos
            if info[4] and isinstance(info[4][0], str)
        }
        if any(not _is_global_ip(ip) for ip in resolved_ips):
            return False, "Target resolves to a private or restricted IP address."
    except socket.gaierror:
        pass
    except Exception:
        return False, "Unable to validate target hostname."

    return True, None


def safe_screenshot_path(base_dir: Path, name: str) -> Path | None:
    """Resolve `name` strictly as a single filename inside `base_dir`, rejecting
    path separators, parent-traversal segments, drive prefixes, or symlinks."""
    if not name or "\\" in name or "/" in name or ".." in name or ":" in name:
        return None
    if Path(name).name != name:
        return None
    base_resolved = base_dir.resolve()
    candidate = (base_resolved / name).resolve()
    if candidate.parent != base_resolved:
        return None
    return candidate


def client_ip_from_headers(forwarded_for: str | None, fallback_host: str | None) -> str:
    if forwarded_for:
        first = forwarded_for.split(",")[0].strip()
        if first:
            return first
    return fallback_host or "unknown"


class SlidingWindowRateLimiter:
    """Thread-safe per-key sliding-window rate limiter."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        if limit <= 0:
            return True, 0
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            q = self._hits[key]
            while q and q[0] <= cutoff:
                q.popleft()
            if len(q) >= limit:
                retry_after = max(1, int(window_seconds - (now - q[0])) + 1)
                return False, retry_after
            q.append(now)
            return True, 0

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


def detect_bot_protection(obs: dict) -> str | None:
    """Detect unambiguous third-party WAF or anti-bot interstitial pages.

    Returns an explanatory failure reason if the observed page matches a
    challenge or block screen (Cloudflare, Akamai Access Denied, CAPTCHA gate)
    with minimal interactive page controls, otherwise None.
    """
    title = str(obs.get("title") or "").strip()
    title_lower = title.lower()
    body_lower = str(obs.get("text_sample") or "").lower()
    elements = obs.get("elements") or []
    elem_count = len(elements) if isinstance(elements, list) else 0

    if (
        title_lower == "attention required! | cloudflare"
        or ("cloudflare" in title_lower and "sorry, you have been blocked" in body_lower)
        or (
            "sorry, you have been blocked" in body_lower
            and "unable to access" in body_lower
            and elem_count <= 10
        )
    ):
        return (
            f"Target site blocked automated Chromium access via Cloudflare anti-bot protection "
            f"(page title: '{title or 'Cloudflare Block'}')."
        )

    if (
        title_lower in ("just a moment...", "verify you are human", "human verification")
        and elem_count <= 8
        and (
            "cloudflare" in body_lower
            or "verify you are human" in body_lower
            or "ray id" in body_lower
        )
    ):
        return (
            f"Target site presented an interactive anti-bot verification challenge "
            f"(page title: '{title}')."
        )

    if (
        "access denied" in title_lower
        and elem_count <= 8
        and (
            "you don't have permission" in body_lower
            or "reference #" in body_lower
            or "edgesuite" in body_lower
        )
    ):
        return (
            f"Target site denied automated Chromium access at the edge/WAF layer "
            f"(page title: '{title}')."
        )

    if "unusual traffic from your computer network" in body_lower and elem_count <= 8:
        return "Target site triggered an automated-traffic CAPTCHA gate."

    return None
