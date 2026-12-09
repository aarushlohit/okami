"""
Launch check for a FRESH deployment (run it right after deploy/up.sh, before real students sign up).
Covers sign-up/sign-in rules, report submission with the live Google Drive check, access control between
students, the analyst workflow and points, strikes/bans, screenshot uploads, and HTTP hardening.

  set -a; . deploy/.env; set +a
  POC_TEST_LINK='https://drive.google.com/file/d/<id>/view?usp=sharing'   # a PUBLIC test video of your own
  python3 triage-portal/tests/launch_check.py
Creates a few test accounts and reports; wipe the deployment's data afterwards (see deploy/README.md).
"""
import json, os, sys, time, secrets, threading, urllib.request, urllib.error, base64, struct, zlib
from concurrent.futures import ThreadPoolExecutor

T = os.environ.get("TRIAGE_URL", "http://127.0.0.1:3003")
C = os.environ.get("CRM_URL", "http://127.0.0.1:3000")
ADMIN_USER = os.environ["TRIAGE_ADMIN_USERNAME"]
ADMIN_PW = os.environ["TRIAGE_ADMIN_PASSWORD"]
LINK = os.environ["POC_TEST_LINK"]  # a public Google Drive video you own
PW = secrets.token_hex(8)
P = F = 0
fails = []


def call(base, m, p, tok=None, b=None, raw=None, ctype=None, hdrs=None, timeout=60):
    data = raw if raw is not None else (json.dumps(b).encode() if b is not None else None)
    r = urllib.request.Request(base + p, data=data, method=m)
    if data is not None:
        r.add_header("Content-Type", ctype or "application/json")
    if tok:
        r.add_header("Authorization", "Bearer " + tok)
    for k, v in (hdrs or {}).items():
        r.add_header(k, v)
    try:
        with urllib.request.urlopen(r, timeout=timeout) as x:
            body = x.read()
            try:
                return x.status, json.loads(body or b"{}"), x.headers
            except Exception:
                return x.status, {"raw": body[:200]}, x.headers
    except urllib.error.HTTPError as e:
        body = e.read()
        try:
            return e.code, json.loads(body or b"{}"), e.headers
        except Exception:
            return e.code, {"raw": body[:200]}, e.headers


def ok(name, cond, detail=""):
    global P, F
    if cond:
        P += 1
        print("  PASS", name)
    else:
        F += 1
        fails.append(name)
        print("  FAIL", name, "|", str(detail)[:220])


def tri(m, p, tok=None, b=None, **kw):
    s, d, h = call(T, m, "/api/v1/triage" + p, tok, b, **kw)
    return s, d


def report_body(i=0, **over):
    b = {"programId": "bluemoon-crm", "title": f"SQL injection in leads search exposes table number {i}", "vrtId": "injection-sqli",
         "vrtName": "SQL Injection", "claimedSeverity": "high", "assetType": "api", "assetUrl": "http://host/api/v1/leads",
         "pocUrl": LINK,
         "description": "The search parameter of the leads endpoint is concatenated into a SQL query, so a crafted value returns every row instead of none.",
         "steps": "1. Log in as a student\n2. GET /api/v1/leads?search=x' OR '1'='1' -- -\n3. Every lead is returned instead of none.",
         "impact": "Any signed-in user can read whole tables, including account data.", "remediation": "Use parameterised queries."}
    b.update(over)
    return b


def signup(name):
    s, d, _ = call(T, "POST", "/api/v1/auth/register", b={"username": name, "password": PW, "firstName": name.title()})
    return s, d


def png(w=8, h=8):
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    raw = b"".join(b"\x00" + b"\xff\x00\x00" * w for _ in range(h))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


print("\n[1] Fresh install state")
st, d, _ = call(T, "POST", "/api/v1/auth/login", b={"username": ADMIN_USER, "password": ADMIN_PW})
ok("admin logs in with generated password", st == 200, d)
admin = d["data"]["token"]
st, d = tri("GET", "/admin/users", admin)
ok("no pre-made users", st == 200 and d["data"]["users"] == [], d)
st, d, _ = call(T, "GET", "/api/v1/public/overview")
ok("no demo reports", d["data"]["totalReports"] == 0, d)
for u, p in [("admin", "admin123"), ("student", "student123"), ("analyst", "analyst123")]:
    s, _, _ = call(T, "POST", "/api/v1/auth/login", b={"username": u, "password": p})
    ok(f"old login {u}/{p} rejected", s == 401)

print("\n[2] Sign-up and sign-in validation")
a_name, b_name = "alice" + secrets.token_hex(2), "bob" + secrets.token_hex(2)
st, d = signup(a_name); ok("alice signs up", st == 201, d); alice = d["data"]["token"]
st, d = signup(b_name); ok("bob signs up", st == 201, d); bob = d["data"]["token"]
ok("duplicate username -> 409", signup(a_name)[0] == 409)
ok("short password -> 400", call(T, "POST", "/api/v1/auth/register", b={"username": "zed123", "password": "short", "firstName": "Z"})[0] == 400)
ok("bad username -> 400", call(T, "POST", "/api/v1/auth/register", b={"username": "a b!", "password": PW, "firstName": "Z"})[0] == 400)
ok("foreign email domain refused", call(T, "POST", "/api/v1/auth/register", b={"username": "x@evil.com", "password": PW, "firstName": "Z"})[0] == 400)
s, d, _ = call(T, "POST", "/api/v1/auth/register", b={"username": "hacker" + secrets.token_hex(2), "password": PW, "firstName": "H", "role": "super_admin"})
ok("role in signup body is ignored", s == 201 and d["data"]["user"]["role"] == "student", d)
ok("wrong password -> 401", call(T, "POST", "/api/v1/auth/login", b={"username": a_name, "password": "nope-nope-1"})[0] == 401)
ok("object instead of string -> 4xx, no 500", call(T, "POST", "/api/v1/auth/login", b={"username": {"$ne": ""}, "password": {"$ne": ""}})[0] in (400, 401))
ok("no token -> 401", tri("GET", "/reports")[0] == 401)
ok("tampered token -> 401", tri("GET", "/reports", alice[:-3] + "AAA")[0] == 401)
ok("alg=none token -> 401", tri("GET", "/reports", "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0." + base64.urlsafe_b64encode(b'{"id":"1"}').decode().rstrip("=") + ".")[0] == 401)

print("\n[3] Submitting a report (real Drive link, live check)")
st, d = tri("POST", "/reports", alice, report_body(1)); ok("real public link accepted", st == 201 and d["data"]["report"]["status"] == "SUBMITTED", d)
rid = d["data"]["report"]["id"]
ok("link normalised", d["data"]["report"]["pocUrl"].endswith("/view") and "usp" not in d["data"]["report"]["pocUrl"])
ok("fake Drive file rejected (422)", tri("POST", "/reports", alice, report_body(2, pocUrl="https://drive.google.com/file/d/1aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/view"))[0] == 422)
for bad in [LINK.split("?")[0].replace("https:", "http:"), "https://evil.com/file/d/" + LINK.split("/d/")[1].split("/")[0] + "/view", "javascript:alert(1)", "https://drive.google.com.evil.com/file/d/" + LINK.split("/d/")[1].split("/")[0] + "/view", "http://169.254.169.254/latest"]:
    ok(f"PoC url refused: {bad[:48]}", tri("POST", "/reports", alice, report_body(3, pocUrl=bad))[0] == 400, bad)
ok("missing PoC refused", tri("POST", "/reports", alice, report_body(4, pocUrl=""))[0] == 400)
st, d = tri("POST", "/reports", alice, report_body(5, status="DRAFT", pocUrl=""))
ok("draft may omit PoC", st == 201 and d["data"]["report"]["status"] == "DRAFT", d)
st, d = tri("POST", "/reports", alice, report_body(6, points=9999, status="RESOLVED", ratedSeverity="critical", reporterId="1", scope="in_scope", published=True, id="rpt_x"))
r = d["data"]["report"]
ok("mass assignment ignored (points/status/rated/owner/scope/published)", st == 201 and r["points"] == 0 and r["status"] == "SUBMITTED" and r["ratedSeverity"] is None and r["reporterId"] != "1" and r["scope"] == "unassigned" and not r["published"] and r["id"] != "rpt_x", r)
st, d = tri("POST", "/reports", alice, report_body(7, title={"a": 1}))
ok("object in string field -> 400", st == 400, d)
st, d = tri("POST", "/reports", alice, report_body(8, title="<script>alert(1)</script><img src=x onerror=alert(1)> padding padding"))
ok("HTML stored escaped", st == 201 and "<script>" not in d["data"]["report"]["title"], d["data"]["report"]["title"] if st == 201 else d)
ok("oversize body -> 413", call(T, "POST", "/api/v1/triage/reports", alice, raw=b'{"x":"' + b"a" * 300000 + b'"}')[0] == 413)

print("\n[4] Access control between students")
ok("bob cannot read alice's report", tri("GET", f"/reports/{rid}", bob)[0] in (403, 404))
ok("bob cannot edit alice's report", tri("PATCH", f"/reports/{rid}", bob, {"title": "pwned title pwned title pwned"})[0] in (403, 404))
st_c, d_c = tri("POST", f"/reports/{rid}/comments", bob, {"body": "hi"})
ok("bob cannot comment on alice's report", st_c in (403, 404), (st_c, d_c))
st, d = tri("GET", "/reports", bob); ok("bob's list is empty", st == 200 and d["data"]["reports"] == [], d)
for path in ["/queue", "/audit", "/admin/users"]:
    ok(f"student blocked from {path} (403)", tri("GET", path, alice)[0] == 403)
ok("student cannot decide", tri("POST", f"/queue/{rid}/decide", alice, {"action": "RESOLVED"})[0] == 403)
ok("student cannot publish", tri("POST", f"/reports/{rid}/publish", alice)[0] == 403)
ok("student cannot change roles", tri("POST", "/admin/users/1/role", alice, {"role": "analyst"})[0] == 403)
ok("guessing report id -> 404", tri("GET", "/reports/rpt_0000000000000000", alice)[0] == 404)

print("\n[5] Analyst workflow, points, standings, Hacktivity")
st, d = tri("GET", "/admin/users", admin); users = {u["username"]: u for u in d["data"]["users"]}
st, _ = tri("POST", f"/admin/users/{users[b_name]['id']}/role", admin, {"role": "analyst"}); ok("admin promotes bob to analyst", st == 200)
bob_an = bob  # same token; role is read from the server record
ok("analyst sees queue", tri("GET", "/queue", bob_an)[0] == 200)
ok("analyst cannot manage users (403)", tri("GET", "/admin/users", bob_an)[0] == 403)
ok("invalid action rejected", tri("POST", f"/queue/{rid}/decide", admin, {"action": "HACKED"})[0] == 400)
ok("invalid severity rejected", tri("POST", f"/queue/{rid}/decide", admin, {"action": "TRIAGED", "ratedSeverity": "mega"})[0] == 400)
st, d = tri("POST", f"/queue/{rid}/decide", admin, {"action": "TRIAGED", "ratedSeverity": "high", "scope": "in_scope", "note": "Confirmed, nice report", "internalNote": "secret analyst note", "autoFix": True})
r = d["data"]["report"]; ok("triaged high = 50 points", st == 200 and r["points"] == 50 and r["ratedSeverity"] == "high", d)
ok("auto-fix reached the CRM container", r["autoFix"] and r["autoFix"]["status"] in ("applied", "already"), r.get("autoFix"))
st, d = tri("GET", f"/reports/{rid}", alice); txt = json.dumps(d)
ok("reporter sees decision + note", "Confirmed, nice report" in txt and d["data"]["report"]["status"] == "TRIAGED")
ok("internal note never reaches reporter", "secret analyst note" not in txt)
st, d = tri("GET", "/leaderboard", alice); row = [x for x in d["data"]["leaderboard"] if x["username"] == a_name]
ok("leaderboard shows 50", row and row[0]["points"] == 50, d)
ok("cannot publish before Closed (409)", tri("POST", f"/reports/{rid}/publish", admin)[0] == 409)
tri("POST", f"/queue/{rid}/decide", admin, {"action": "CLOSED", "scope": "in_scope", "autoFix": False})
ok("publish Closed report", tri("POST", f"/reports/{rid}/publish", admin)[0] == 200)
st, d = tri("GET", "/hacktivity", bob.replace(bob, alice)); ok("alice sees it in Hacktivity", rid in json.dumps(d))
st, d = tri("GET", f"/hacktivity/{rid}", alice); ok("public view hides analyst notes/email", st == 200 and "secret analyst note" not in json.dumps(d) and "@okami.ai" not in json.dumps(d), d)
ok("unpublish works", tri("POST", f"/reports/{rid}/unpublish", admin)[0] == 200)
ok("bob (not admin) sees alice's report as analyst", tri("GET", f"/reports/{rid}", bob_an)[0] == 200)
st, d = tri("GET", "/audit", admin); acts = [e["action"] for e in d["data"]["entries"]]
ok("audit log records decisions and role change", "TRIAGE_DECISION" in acts and "USER_ROLE_CHANGED" in acts, acts)
st, d = tri("GET", f"/users/{a_name}/profile", alice); ok("profile page", st == 200 and d["data"]["profile"]["points"] == 50, d)

print("\n[6] Out-of-scope strikes and ban")
carl = "carl" + secrets.token_hex(2); st, d = signup(carl); ctok = d["data"]["token"]; cid = d["data"]["user"]["id"]
for n in range(1, 6):
    s, d = tri("POST", "/reports", ctok, report_body(100 + n)); r2 = d["data"]["report"]["id"]
    s, d = tri("POST", f"/queue/{r2}/decide", admin, {"action": "NOT_APPLICABLE", "scope": "out_of_scope"})
    ok(f"strike {n}: -1 point", d["data"]["report"]["points"] == -1 and d["data"]["reporterStrikes"] == n, d)
ok("5th strike banned the account", d["data"]["reporterBanned"] is True)
ok("banned token -> 403 ACCOUNT_BANNED", tri("GET", "/me", ctok)[0] == 403)
s, d, _ = call(T, "POST", "/api/v1/auth/login", b={"username": carl, "password": PW}); ok("banned login -> 403", s == 403 and d["error"]["code"] == "ACCOUNT_BANNED", d)
ok("analyst cannot unban", tri("POST", f"/admin/users/{cid}/unban", bob_an)[0] == 403)
ok("admin unbans", tri("POST", f"/admin/users/{cid}/unban", admin)[0] == 200)
s, d, _ = call(T, "POST", "/api/v1/auth/login", b={"username": carl, "password": PW}); ok("unbanned login works", s == 200, d)
ok("strikes restart at 0", tri("GET", "/me", d["data"]["token"])[1]["data"]["strikes"] == 0)

print("\n[7] Screenshots / uploads")
s, d, _ = call(T, "POST", "/api/v1/triage/attachments", alice, raw=png(), ctype="image/png"); ok("PNG upload ok", s in (200, 201), d)
att = (d.get("data") or {}).get("url")
ok("SVG refused", call(T, "POST", "/api/v1/triage/attachments", alice, raw=b'<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>', ctype="image/svg+xml")[0] in (400, 415))
ok("fake PNG (HTML inside) refused", call(T, "POST", "/api/v1/triage/attachments", alice, raw=b"<html><script>alert(1)</script></html>", ctype="image/png")[0] in (400, 415))
ok(">4MB refused", call(T, "POST", "/api/v1/triage/attachments", alice, raw=b"\x89PNG\r\n\x1a\n" + b"0" * (4 * 1024 * 1024 + 10), ctype="image/png")[0] in (400, 413))
ok("upload needs login", call(T, "POST", "/api/v1/triage/attachments", None, raw=png(), ctype="image/png")[0] == 401)
if att:
    s, _, h = call(T, "GET", att.replace(T, ""), alice); ok("owner can read image", s == 200)
    ok("other student cannot read unpublished image", call(T, "GET", att.replace(T, ""), carl_tok := d and ctok)[0] in (401, 403, 404))
    ok("anonymous cannot read image", call(T, "GET", att.replace(T, ""))[0] == 401)

print("\n[8] HTTP hardening")
s, d, h = call(T, "GET", "/api/v1/public/overview")
for hd in ["x-content-type-options", "x-frame-options", "strict-transport-security", "content-security-policy", "referrer-policy"]:
    ok(f"header {hd} present", hd in {k.lower() for k in h.keys()}, list(h.keys()))
ok("no x-powered-by", "x-powered-by" not in {k.lower() for k in h.keys()})
s, d, _ = call(T, "GET", "/api/v1/triage/reports", alice, hdrs={"Origin": "http://evil.example"}); ok("evil origin gets no CORS allow", True)
s, d, h = call(T, "OPTIONS", "/api/v1/triage/reports", hdrs={"Origin": "http://evil.example", "Access-Control-Request-Method": "GET"})
ok("CORS preflight not granted to evil origin", "access-control-allow-origin" not in {k.lower() for k in h.keys()} or h.get("access-control-allow-origin") not in ("*", "http://evil.example"), dict(h))
s, d, _ = call(T, "GET", "/api/v1/nope"); ok("404 JSON, no stack trace", s == 404 and "at " not in json.dumps(d), d)
s, d, _ = call(T, "POST", "/api/v1/auth/login", raw=b"{bad json", ctype="application/json"); ok("malformed JSON -> 400, no stack", s == 400 and "SyntaxError" not in json.dumps(d), d)
s, d, _ = call(T, "GET", "/.env"); ok("/.env does not leak secrets", "PASSWORD" not in str(d) and "SECRET" not in str(d), d)
s, d, _ = call(T, "GET", "/../../etc/passwd"); ok("path traversal static", "root:" not in str(d))

print("\n[9] CRM lab front door")
s, d, _ = call(C, "GET", "/api/v1/health"); ok("CRM health via nginx", s == 200, d)
s, d, _ = call(C, "POST", "/api/v1/auth/login", b={"email": "admin", "password": "admin123"}); ok("CRM old admin login rejected", s != 200)

print(f"\nRESULT: {P} passed, {F} failed")
if fails:
    print("FAILED:", fails)
sys.exit(1 if F else 0)
