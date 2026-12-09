#!/usr/bin/env python3
"""
Blue Moon triage: program choice, PoC video link, image attachments, Markdown
length. Run the triage API with POC_VERIFY=off (Google is not contacted);
the public-link check itself is covered by test_poc_verify.js.
"""
import json
import os
import struct
import sys
import urllib.request
import urllib.error
import zlib

TEST_PW = os.environ["TEST_PASSWORD"]
ADMIN_USER = os.environ.get("TRIAGE_ADMIN_USERNAME", "admin")
ADMIN_PW = os.environ["TRIAGE_ADMIN_PW"]

TRI = os.environ.get("TRIAGE_API", "http://localhost:3002")
PUBLIC_POC = "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view?usp=sharing"
passed = failed = 0


def call(method, path, token=None, body=None, raw=None, ctype=None):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    r = urllib.request.Request(TRI + path, data=data, method=method)
    r.add_header("Accept", "application/json")
    if raw is not None:
        r.add_header("Content-Type", ctype or "application/octet-stream")
    elif data:
        r.add_header("Content-Type", "application/json")
    if token:
        r.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(r, timeout=20) as resp:
            body_bytes = resp.read()
            ct = resp.headers.get("Content-Type", "")
            hdrs = dict(resp.headers)
            if "json" in ct:
                return resp.status, json.loads(body_bytes.decode() or "{}"), hdrs
            return resp.status, body_bytes, hdrs
    except urllib.error.HTTPError as e:
        b = e.read()
        try:
            return e.code, json.loads(b.decode()), dict(e.headers)
        except Exception:
            return e.code, {"raw": b[:100]}, dict(e.headers)


def check(name, cond, detail=""):
    global passed, failed
    if cond:
        passed += 1
        print(f"  PASS  {name}")
    else:
        failed += 1
        print(f"  FAIL  {name}  {detail}")


def login(u, p):
    st, d, _ = call("POST", "/api/v1/auth/login", body={"username": u, "password": p})
    return d["data"]["token"]


def png(w=2, h=2):
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    raw = b"".join(b"\x00" + b"\xc8\x10\x2e" * w for _ in range(h))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


def body(**over):
    b = {
        "programId": "bluemoon-crm",
        "title": "Stored XSS in ticket description runs script for the next viewer",
        "vrtId": "injection-xss", "vrtName": "Cross-Site Scripting",
        "claimedSeverity": "medium", "assetType": "api",
        "assetUrl": "http://localhost:3001/api/v1/tickets",
        "pocUrl": PUBLIC_POC,
        "description": "## Summary\nThe ticket **description** is stored and shown without escaping.\n\n```html\n<img src=x onerror=alert(1)>\n```",
        "steps": "1. Log in\n2. POST /tickets with the payload above\n3. Open the ticket list",
        "impact": "Script runs in a staff member's browser when they open the ticket.",
        "remediation": "Escape output and store plain text.",
    }
    b.update(over)
    return b


student = login("student", TEST_PW)
admin = login(ADMIN_USER, ADMIN_PW)
print("\nBlue Moon triage: program, PoC video, images, Markdown")

print("\n[1] Program selection")
st, d, _ = call("POST", "/api/v1/triage/reports", student, body())
check("report filed against the chosen program", st == 201 and d["data"]["report"]["program"] == "bluemoon-crm" and d["data"]["report"]["programName"] == "Bluemoon CRM", f"{st} {d}")
rid = d["data"]["report"]["id"]
st, d, _ = call("POST", "/api/v1/triage/reports", student, body(programId="no-such-program"))
check("unknown program rejected -> 400", st == 400, f"{st}")
st, d, _ = call("POST", "/api/v1/triage/reports", student, body(programId={"$ne": ""}))
check("object as program rejected -> 400", st == 400)

print("\n[2] Proof-of-concept video link")
st, d, _ = call("POST", "/api/v1/triage/reports", student, body(pocUrl=""))
check("submitting without a PoC link -> 400 POC_REQUIRED", st == 400 and d["error"]["code"] == "POC_REQUIRED", f"{st} {d}")
st, d, _ = call("POST", "/api/v1/triage/reports", student, {k: v for k, v in body().items() if k != "pocUrl"})
check("missing pocUrl field -> 400 POC_REQUIRED", st == 400 and d["error"]["code"] == "POC_REQUIRED")
for bad, why in [
    ("https://example.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view", "other host"),
    ("http://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view", "http not https"),
    ("https://drive.google.com.evil.io/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view", "lookalike host"),
    ("https://user:pw@drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view", "credentials in url"),
    ("https://drive.google.com/drive/folders/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms", "folder, not a file"),
    ("https://drive.google.com/file/d/short/view", "id too short"),
    ("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "youtube"),
    ("javascript:alert(1)", "javascript scheme"),
]:
    st, d, _ = call("POST", "/api/v1/triage/reports", student, body(pocUrl=bad))
    check(f"rejects PoC link: {why}", st == 400 and d["error"]["code"] in ("POC_INVALID", "INVALID_INPUT"), f"{st} {d}")
st, d, _ = call("POST", "/api/v1/triage/reports", student, body(pocUrl={"a": 1}))
check("object as PoC link rejected -> 400", st == 400)
st, d, _ = call("POST", "/api/v1/triage/reports", student, body(pocUrl="https://drive.google.com/open?id=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"))
check("drive open?id= link accepted", st == 201, f"{st} {d}")
check("link stored in canonical form", d["data"]["report"]["pocUrl"] == "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view", d["data"]["report"].get("pocUrl"))
st, d, _ = call("POST", "/api/v1/triage/reports", student, body(status="DRAFT", pocUrl=""))
check("a draft may leave the PoC link empty", st == 201 and d["data"]["report"]["status"] == "DRAFT", f"{st} {d}")
draft = d["data"]["report"]["id"]
st, d, _ = call("PATCH", f"/api/v1/triage/reports/{draft}", student, {"resubmit": True})
check("draft cannot be submitted without a PoC link", st == 400 and d["error"]["code"] == "POC_REQUIRED", f"{st} {d}")
st, d, _ = call("PATCH", f"/api/v1/triage/reports/{draft}", student, {"pocUrl": PUBLIC_POC, "resubmit": True})
check("draft submits once the link is added", st == 200 and d["data"]["report"]["status"] == "SUBMITTED", f"{st} {d}")
st, d, _ = call("GET", f"/api/v1/triage/reports/{rid}", student)
check("report detail returns the PoC link", d["data"]["report"]["pocUrl"].startswith("https://drive.google.com/file/d/"))

print("\n[3] Markdown fields")
long_md = "# Heading\n" + ("Paragraph with `code` and **bold** text.\n" * 150)
st, d, _ = call("POST", "/api/v1/triage/reports", student, body(description=long_md))
check("long Markdown description accepted (> 4000 chars)", st == 201 and len(long_md) > 4000, f"{st}")
st, d, _ = call("POST", "/api/v1/triage/reports", student, body(description="x" * 10001))
check("description over 10000 chars rejected", st == 400)
st, d, _ = call("GET", f"/api/v1/triage/reports/{rid}", student)
desc = d["data"]["report"]["description"]
check("HTML in Markdown is escaped before storage", "<img" not in desc and "&lt;img" in desc, desc[:120])

print("\n[4] Image attachments")
img = png()
st, d, _ = call("POST", "/api/v1/triage/attachments", None, raw=img, ctype="image/png")
check("upload needs a login -> 401", st == 401)
st, d, _ = call("POST", "/api/v1/triage/attachments", student, raw=img, ctype="image/png")
check("PNG uploads", st == 201 and d["data"]["url"].startswith("/api/v1/triage/attachments/att_"), f"{st} {d}")
att = d["data"]["id"]
check("response gives ready-made Markdown", d["data"]["markdown"].startswith("![screenshot]("))
st, got, h = call("GET", f"/api/v1/triage/attachments/{att}", student)
check("uploader can read it back", st == 200 and got == img)
check("served as image/png with nosniff", h.get("Content-Type") == "image/png" and h.get("X-Content-Type-Options") == "nosniff", str(h))
check("served with a locked-down CSP", "default-src 'none'" in h.get("Content-Security-Policy", ""))
st, d, _ = call("GET", f"/api/v1/triage/attachments/{att}", admin)
check("an analyst can read any attachment", st == 200)
st, d, _ = call("POST", "/api/v1/auth/register", None, body={"username": "otherstudent", "password": "Other#12345", "firstName": "Other"})
if st != 201:
    st, d, _ = call("POST", "/api/v1/auth/login", None, body={"username": "otherstudent", "password": "Other#12345"})
stranger = d["data"]["token"]
st, d, _ = call("GET", f"/api/v1/triage/attachments/{att}", stranger)
check("another student cannot read it -> 404", st == 404)
st, d, _ = call("GET", f"/api/v1/triage/attachments/{att}")
check("unauthenticated read -> 401", st == 401)
st, d, _ = call("GET", "/api/v1/triage/attachments/..%2F..%2Fetc%2Fpasswd", student)
check("path traversal id -> 404", st == 404)
st, d, _ = call("POST", "/api/v1/triage/attachments", student, raw=b"<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>", ctype="image/svg+xml")
check("SVG refused -> 415", st == 415)
st, d, _ = call("POST", "/api/v1/triage/attachments", student, raw=b"<?php system($_GET[0]); ?>", ctype="image/png")
check("non-image bytes labelled image/png refused -> 415", st == 415)
st, d, _ = call("POST", "/api/v1/triage/attachments", student, raw=b"\x89PNG\r\n\x1a\n" + b"0" * (5 * 1024 * 1024), ctype="image/png")
check("file over 4 MB refused -> 413", st == 413, f"{st}")
st, d, _ = call("POST", "/api/v1/triage/attachments", student, raw=b"", ctype="image/png")
check("empty upload refused -> 400", st == 400)

print("\n[5] Images in a published report")
md = f"Evidence:\n\n![screenshot](/api/v1/triage/attachments/{att})"
st, d, _ = call("POST", "/api/v1/triage/reports", student, body(steps="1. Open the page\n" + md, title="Stored XSS shows an alert when staff open the ticket page"))
check("report embedding the image is filed", st == 201, f"{st} {d}")
r2 = d["data"]["report"]["id"]
st, d, _ = call("GET", f"/api/v1/triage/attachments/{att}", stranger)
check("image stays private while the report is unpublished", st == 404)
for action in ("TRIAGED", "CLOSED"):
    call("POST", f"/api/v1/triage/queue/{r2}/decide", admin, {"action": action, "ratedSeverity": "medium", "scope": "in_scope", "autoFix": False})
st, d, _ = call("POST", f"/api/v1/triage/reports/{r2}/publish", admin)
check("closed report published", st == 200)
st, got, _ = call("GET", f"/api/v1/triage/attachments/{att}", stranger)
check("once published, any signed-in user can see its image", st == 200 and got == img)
st, d, _ = call("GET", f"/api/v1/triage/hacktivity/{r2}", stranger)
check("Hacktivity shows the PoC link", st == 200 and d["data"]["report"]["pocUrl"].startswith("https://drive.google.com/file/d/"), str(d)[:150])
# a second student cannot publish someone else's private image by embedding it
st, d, _ = call("POST", "/api/v1/triage/attachments", student, raw=png(3, 3), ctype="image/png")
att2 = d["data"]["id"]
st, d, _ = call("POST", "/api/v1/triage/reports", stranger, body(steps=f"1. See\n![x](/api/v1/triage/attachments/{att2})", title="Borrowed image reference in a different student's report"))
r3 = d["data"]["report"]["id"]
for action in ("TRIAGED", "CLOSED"):
    call("POST", f"/api/v1/triage/queue/{r3}/decide", admin, {"action": action, "ratedSeverity": "low", "scope": "in_scope", "autoFix": False})
call("POST", f"/api/v1/triage/reports/{r3}/publish", admin)
st, d, _ = call("POST", "/api/v1/auth/register", None, body={"username": "thirdstudent", "password": "Third#12345", "firstName": "Third"})
if st != 201:
    st, d, _ = call("POST", "/api/v1/auth/login", None, body={"username": "thirdstudent", "password": "Third#12345"})
third = d["data"]["token"]
st, d, _ = call("GET", f"/api/v1/triage/attachments/{att2}", third)
check("embedding someone else's image in a published report does not expose it", st == 404, f"{st}")

print("\n" + "=" * 70)
print(f"RESULT: {passed} passed, {failed} failed")
print("=" * 70)
sys.exit(1 if failed else 0)
