"""SSRF protections for the URL scanner.

Every user-supplied URL is validated *and* its DNS resolution is checked
before any fetch/navigation. Redirects are re-validated hop by hop in the
static-fetch path. Residual risk (DNS rebinding between check and connect)
is documented in docs/privacy.md and docs/architecture.md.
"""
from __future__ import annotations

import ipaddress
import socket
from urllib.parse import urlsplit

ALLOWED_SCHEMES = {"http", "https"}
BLOCKED_HOSTNAMES = {
    "localhost",
    "metadata.google.internal",
    "metadata",
    "instance-data",
}
BLOCKED_SUFFIXES = (".localhost", ".local", ".internal", ".intranet", ".lan", ".home")


class URLSecurityError(ValueError):
    """Raised when a URL is unsafe or malformed. Surfaced to the user as-is."""


def is_blocked_ip(ip: str) -> bool:
    try:
        addr = ipaddress.ip_address(ip)
    except ValueError:
        return True  # unparseable -> treat as unsafe
    if getattr(addr, "ipv4_mapped", None) is not None:
        addr = addr.ipv4_mapped
    return (
        not addr.is_global
        or addr.is_private
        or addr.is_loopback
        or addr.is_link_local
        or addr.is_multicast
        or addr.is_reserved
        or addr.is_unspecified
        or getattr(addr, "is_site_local", False)
    )


def validate_url_syntax(url: str) -> str:
    url = (url or "").strip()
    if not url:
        raise URLSecurityError("URL is required.")
    if len(url) > 2048:
        raise URLSecurityError("URL is too long.")
    parts = urlsplit(url)
    if parts.scheme.lower() not in ALLOWED_SCHEMES:
        raise URLSecurityError("Only http:// and https:// URLs can be scanned.")
    if parts.username or parts.password:
        raise URLSecurityError("URLs with embedded credentials are not allowed.")
    host = (parts.hostname or "").lower().rstrip(".")
    if not host:
        raise URLSecurityError("URL must include a host name.")
    if host in BLOCKED_HOSTNAMES or host.endswith(BLOCKED_SUFFIXES):
        raise URLSecurityError("Local and internal hosts cannot be scanned.")
    # Bare IP literal: check immediately without DNS.
    try:
        ipaddress.ip_address(host)
    except ValueError:
        pass
    else:
        if is_blocked_ip(host):
            raise URLSecurityError("Private, loopback or link-local IP addresses cannot be scanned.")
    return url


def resolve_and_validate(url: str, resolver=None) -> list[str]:
    """Resolve the host and ensure *every* answer is a public address."""
    validate_url_syntax(url)
    parts = urlsplit(url)
    host = parts.hostname or ""
    port = parts.port or (443 if parts.scheme == "https" else 80)
    resolve = resolver or socket.getaddrinfo
    try:
        infos = resolve(host, port, proto=socket.IPPROTO_TCP)
    except Exception as exc:  # DNS failure / NXDOMAIN
        raise URLSecurityError(f"Could not resolve host '{host}': {exc}") from exc
    ips: list[str] = []
    for info in infos:
        ip = info[4][0]
        if ip not in ips:
            ips.append(ip)
    if not ips:
        raise URLSecurityError(f"Could not resolve host '{host}'.")
    for ip in ips:
        if is_blocked_ip(ip):
            raise URLSecurityError(
                "The host resolves to a private, loopback or link-local address. "
                "Scanning internal addresses is blocked for security."
            )
    return ips
