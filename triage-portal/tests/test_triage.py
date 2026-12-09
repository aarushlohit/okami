#!/usr/bin/env python3
"""Blue Moon Crowd Triage - functional + security-control test suite."""
import os
import json
import urllib.request
import urllib.error

TEST_PW = os.environ["TEST_PASSWORD"]
ADMIN_USER = os.environ.get("TRIAGE_ADMIN_USERNAME", "admin")
ADMIN_PW = os.environ["TRIAGE_ADMIN_PW"]

BASE = os.environ.get("TRIAGE_API", "http://localhost:3002")
passed = 0
failed = 0


def req(method, path, token=None, body=None, headers=None):
    url = BASE + path
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    r.add_header("Accept", "application/json")
    if data:
        r.add_header("Content-Type", "application/json")
    if token:
        r.add_header("Authorization", "Bearer " + token)
    if headers:
        for k, v in headers.items():
            r.add_header(k, v)
    try:
        with urllib.request.urlopen(r, timeout=15) as resp:
            return resp.status, json.loads(resp.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"raw": raw}
    except Exception as e:
        return 0, {"exc": str(e)}


def check(name, cond, detail=""):
    global passed, failed
    if cond:
        passed += 1
        print(f"  PASS  {name}")
    else:
        failed += 1
        print(f"  FAIL  {name}  {detail}")


def login(email, pwd):
    st, d = req("POST", "/api/v1/auth/login", body={"email": email, "password": pwd})
    if st == 200 and d.get("success"):
        return d["data"]["token"]
    return None


print("=" * 70)
print("BLUE MOON CROWD TRIAGE - TEST SUITE")
print("=" * 70)

student = login("student@okami.ai", TEST_PW)
STUDENT_ID = req("GET", "/api/v1/auth/me", token=student)[1]["data"]["user"]["id"]  # the real id, nothing is seeded
admin = login(ADMIN_USER, ADMIN_PW)
check("student login", bool(student))
check("admin login", bool(admin))

# --- auth required -------------------------------------------------
print("\n[1] Authentication")
st, _ = req("GET", "/api/v1/triage/reports")
check("no token -> 401", st == 401, f"got {st}")

st, d = req("GET", "/api/v1/triage/me", token="not-a-jwt")
check("garbage token -> 401", st == 401, f"got {st}")

# --- create report -------------------------------------------------
print("\n[2] Report creation + validation")
good = {
    "title": "SQL injection in leads search allows full database read",
    "vrtId": "injection-sqli",
    "vrtName": "SQL Injection",
    "claimedSeverity": "high",
    "assetType": "api",
    "assetUrl": "http://localhost:3001/api/v1/leads",
    "pocUrl": "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view?usp=sharing",
    "description": "The search parameter is concatenated into a SQL statement without "
    "parameterisation, allowing boolean-based blind extraction of the entire user table.",
    "steps": "1. Authenticate with any valid account\n"
    "2. Send GET /api/v1/leads?search=x%27%20OR%20%271%27%3D%271\n"
    "3. Observe all records returned regardless of input\n"
    "4. Use SUBSTRING() predicates to extract data bit by bit",
    "impact": "Full read access to user credentials and all CRM records in the database.",
    "remediation": "Use parameterised queries and prepared statements for all user input.",
}
st, d = req("POST", "/api/v1/triage/reports", token=student, body=good)
check("create report -> 201", st == 201, f"got {st} {d}")
rid = d.get("data", {}).get("report", {}).get("id", "")
check("report id assigned", bool(rid))
check("quality score = 100", d.get("data", {}).get("quality", {}).get("score") == 100,
      str(d.get("data", {}).get("quality")))
check("points start at 0", d.get("data", {}).get("report", {}).get("points") == 0)
check("ratedSeverity starts null", d.get("data", {}).get("report", {}).get("ratedSeverity") is None)

st, d = req("POST", "/api/v1/triage/reports", token=student,
            body={"title": "x", "claimedSeverity": "extreme", "assetType": "api",
                  "assetUrl": "http://a.b", "description": "d", "steps": "s", "impact": "i"})
check("bad severity enum -> 400", st == 400, f"got {st}")

st, d = req("POST", "/api/v1/triage/reports", token=student,
            body={"title": "x", "claimedSeverity": "high", "assetType": "api",
                  "assetUrl": "javascript:alert(1)", "description": "d",
                  "steps": "s", "impact": "i"})
check("javascript: URL rejected -> 400", st == 400, f"got {st}")

st, d = req("POST", "/api/v1/triage/reports", token=student,
            body={"title": "x", "claimedSeverity": "high", "assetType": "api",
                  "assetUrl": "http://a.b", "description": {"$gt": ""},
                  "steps": "s", "impact": "i"})
check("object in string field -> 400", st == 400, f"got {st}")

st, d = req("POST", "/api/v1/triage/reports", token=student, body={"title": "only title"})
check("missing required fields -> 400", st == 400, f"got {st}")

# --- mass assignment ------------------------------------------------
print("\n[3] Mass assignment")
payload = dict(good)
payload["points"] = 9999
payload["status"] = "RESOLVED"
payload["ratedSeverity"] = "critical"
payload["reporterId"] = "someone-else"
st, d = req("POST", "/api/v1/triage/reports", token=student, body=payload)
r = d.get("data", {}).get("report", {})
check("points cannot be injected", r.get("points") == 0, str(r.get("points")))
check("status cannot be injected", r.get("status") == "SUBMITTED", str(r.get("status")))
check("ratedSeverity cannot be injected", r.get("ratedSeverity") is None, str(r.get("ratedSeverity")))
check("reporterId cannot be injected", r.get("reporterId") == STUDENT_ID, str(r.get("reporterId")))

# --- XSS output encoding -------------------------------------------
print("\n[4] Output encoding")
xss = dict(good)
xss["title"] = "<script>alert('xss')</script> SQLi in search"
st, d = req("POST", "/api/v1/triage/reports", token=student, body=xss)
t = d.get("data", {}).get("report", {}).get("title", "")
check("script tags escaped", "<script>" not in t and "&lt;script&gt;" in t, t)

# --- IDOR -----------------------------------------------------------
print("\n[5] IDOR / object-level access")
# create a report as admin
st, d = req("POST", "/api/v1/triage/reports", token=admin, body=good)
admin_rid = d.get("data", {}).get("report", {}).get("id", "")

st, _ = req("GET", f"/api/v1/triage/reports/{admin_rid}", token=student)
check("student cannot read admin report -> 404", st == 404, f"got {st}")

st, _ = req("PATCH", f"/api/v1/triage/reports/{admin_rid}", token=student,
            body={"title": "hijacked"})
check("student cannot edit admin report -> 404", st == 404, f"got {st}")

st, _ = req("POST", f"/api/v1/triage/reports/{admin_rid}/comments", token=student,
            body={"body": "hello"})
check("student cannot comment on admin report -> 404", st == 404, f"got {st}")

st, d = req("GET", f"/api/v1/triage/reports/{rid}", token=student)
check("student can read own report -> 200", st == 200, f"got {st}")

# --- authorization ---------------------------------------------------
print("\n[6] Role-based authorization")
st, _ = req("GET", "/api/v1/triage/queue", token=student)
check("student blocked from queue -> 403", st == 403, f"got {st}")

st, _ = req("POST", f"/api/v1/triage/queue/{rid}/decide", token=student,
            body={"action": "RESOLVED"})
check("student blocked from deciding -> 403", st == 403, f"got {st}")

st, _ = req("GET", "/api/v1/triage/audit", token=student)
check("student blocked from audit -> 403", st == 403, f"got {st}")

st, d = req("GET", "/api/v1/triage/queue", token=admin)
check("analyst can read queue -> 200", st == 200, f"got {st}")

# --- state machine ---------------------------------------------------
print("\n[7] State machine + points")
st, d = req("POST", f"/api/v1/triage/queue/{rid}/decide", token=admin,
            body={"action": "RESOLVED", "ratedSeverity": "high",
                  "note": "Confirmed and reproducible. Nice write-up."})
r = d.get("data", {}).get("report", {})
check("analyst decision applied", st == 200 and r.get("status") == "RESOLVED", f"{st} {r.get('status')}")
check("rated severity stored", r.get("ratedSeverity") == "high", str(r.get("ratedSeverity")))
check("points derived from severity (50)", r.get("points") == 50, str(r.get("points")))

st, d = req("POST", f"/api/v1/triage/queue/{rid}/decide", token=admin,
            body={"action": "RESOLVED", "ratedSeverity": "critical", "points": 99999})
r = d.get("data", {}).get("report", {})
check("client-supplied points ignored", r.get("points") == 100, str(r.get("points")))

st, d = req("PATCH", f"/api/v1/triage/reports/{rid}", token=student, body={"title": "edited"})
check("reporter cannot edit after triage -> 409", st == 409, f"got {st}")

# --- data minimisation ----------------------------------------------
print("\n[8] Data minimisation (internal notes)")
# Fresh student-owned report so the reporter really can access it.
st, d = req("POST", "/api/v1/triage/reports", token=student, body=good)
rid2 = d.get("data", {}).get("report", {}).get("id", "")
check("second report created", bool(rid2))

st, d = req("POST", f"/api/v1/triage/queue/{rid2}/decide", token=admin,
            body={"action": "NEEDS_MORE_INFO", "note": "Please add reproduction steps.",
                  "internalNote": "SECRET_INTERNAL_MARKER"})
check("decision applied", st == 200, f"got {st}")

st, d = req("GET", f"/api/v1/triage/reports/{rid2}", token=admin)
check("analyst sees own internal note", "SECRET_INTERNAL_MARKER" in json.dumps(d))

st, d = req("GET", f"/api/v1/triage/reports/{rid2}", token=student)
check("reporter CAN access own report", st == 200, f"got {st}")
check("reporter sees analyst feedback", "reproduction steps" in json.dumps(d))
check("reporter CANNOT see internal note", "SECRET_INTERNAL_MARKER" not in json.dumps(d))

# --- pagination bounds ----------------------------------------------
print("\n[9] Bounded pagination")
st, d = req("GET", "/api/v1/triage/reports?limit=9999", token=admin)
check("oversized limit rejected -> 400", st == 400, f"got {st}")
st, d = req("GET", "/api/v1/triage/reports?limit=50", token=admin)
check("limit=50 accepted -> 200", st == 200, f"got {st}")

# --- leaderboard -----------------------------------------------------
print("\n[10] Leaderboard")
st, d = req("GET", "/api/v1/triage/leaderboard", token=student)
lb = d.get("data", {}).get("leaderboard", [])
check("leaderboard returns rows", st == 200 and len(lb) >= 1, f"{st} {len(lb)}")
if lb:
    check("leaderboard shows username + name, no email", "username" in lb[0] and "name" in lb[0] and "email" not in lb[0], str(lb[0]))

# --- persistence -----------------------------------------------------
print("\n[11] Persistence")
st, d = req("GET", "/api/v1/triage/reports?limit=100", token=admin)
check("reports readable", st == 200 and d.get("data", {}).get("meta", {}).get("total", 0) >= 3,
      str(d.get("data", {}).get("meta")))

# --- teardown --------------------------------------------------------
# This suite creates throwaway reports. Drop them so repeat runs and the
# demo queue stay clean.
print("\n[12] Teardown")
st, d = req("POST", "/api/v1/admin/triage/reset", token=admin)
check("demo data restored", st == 200, f"got {st} {d}")

print("\n" + "=" * 70)
print(f"RESULT: {passed} passed, {failed} failed")
print("=" * 70)
raise SystemExit(1 if failed else 0)
