#!/usr/bin/env python3
"""
Blue Moon triage workflow test: scope labels, Closed + publish to Hacktivity,
profiles / Hall of Fame, and the advanced option that fixes the CRM bug when an
analyst triages a report.

Needs BOTH servers running:
  triage API  http://localhost:3002   (TRIAGE_API)
  CRM API     http://localhost:3001   (CRM_API)
The CRM's lab fixes are reset at the start and the end.
"""
import json
import os
import sys
import urllib.parse
import urllib.request
import urllib.error

TEST_PW = os.environ["TEST_PASSWORD"]
ADMIN_USER = os.environ.get("TRIAGE_ADMIN_USERNAME", "admin")
ADMIN_PW = os.environ["TRIAGE_ADMIN_PW"]

TRI = os.environ.get("TRIAGE_API", "http://localhost:3002")
CRM = os.environ.get("CRM_API", "http://localhost:3001")
LAB_TOKEN = os.environ["LAB_FIX_TOKEN"]
passed = failed = 0


def call(base, method, path, token=None, body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(base + path, data=data, method=method)
    r.add_header("Accept", "application/json")
    if data:
        r.add_header("Content-Type", "application/json")
    if token:
        r.add_header("Authorization", "Bearer " + token)
    for k, v in (headers or {}).items():
        r.add_header(k, v)
    try:
        with urllib.request.urlopen(r, timeout=20) as resp:
            return resp.status, json.loads(resp.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"raw": raw}


def tri(m, p, t=None, b=None):
    return call(TRI, m, "/api/v1/triage" + p if not p.startswith("/api") else p, t, b)


def check(name, cond, detail=""):
    global passed, failed
    if cond:
        passed += 1
        print(f"  PASS  {name}")
    else:
        failed += 1
        print(f"  FAIL  {name}  {detail}")


def login(base, user, pw):
    st, d = call(base, "POST", "/api/v1/auth/login", body={"username": user, "password": pw})
    assert st == 200, f"login {user} -> {st} {d}"
    return d["data"]["token"]


def report_body(vrt, name, title):
    return {
        "title": title,
        "vrtId": vrt,
        "vrtName": name,
        "claimedSeverity": "high",
        "assetType": "api",
        "assetUrl": "http://localhost:3001/api/v1/leads",
        "pocUrl": "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view?usp=sharing",
        "description": "The search parameter reaches the database without parameterisation, so a crafted value changes the query and returns data it should not.",
        "steps": "1. Log in as any student\n2. Send GET /api/v1/leads?search=zzz%27%20OR%201=1%20--\n3. Every lead is returned instead of none.",
        "impact": "Any signed-in user can read whole tables, including every account's password column.",
        "remediation": "Use parameterised queries and never build SQL from request values.",
    }


def file_report(student, vrt, name, title):
    st, d = tri("POST", "/reports", student, report_body(vrt, name, title))
    assert st == 201, f"create -> {st} {d}"
    rid = d["data"]["report"]["id"]
    st, d = tri("PATCH", f"/reports/{rid}", student, {"resubmit": True})
    return rid


print("\nBlue Moon triage workflow test")
try:
    call(TRI, "GET", "/api/v1/health")
    call(CRM, "GET", "/api/v1/health")
except Exception as e:  # noqa: BLE001
    sys.exit(f"Both servers must be running: {e}")

student = login(TRI, "student", TEST_PW)
admin = login(TRI, ADMIN_USER, ADMIN_PW)
crm_student = login(CRM, os.environ["CRM_TEST_USER"], os.environ.get("CRM_TEST_PW", TEST_PW))
call(CRM, "POST", "/api/v1/admin/fixes/reset", headers={"X-Lab-Token": LAB_TOKEN})


def sqli_union():
    q = urllib.parse.quote("zzz' UNION SELECT id, email, password, role, 'x', 'x' FROM users -- -")
    st, d = call(CRM, "GET", "/api/v1/leads?search=" + q, crm_student)
    return st, len(d.get("data", {}).get("leads", [])) if st == 200 else 0


# ------------------------------------------------------------ programs
print("\n[1] Programs")
st, d = tri("GET", "/programs", student)
progs = d.get("data", {}).get("programs", [])
check("exactly one program", st == 200 and len(progs) == 1)
check("it is Bluemoon CRM", progs and progs[0]["name"] == "Bluemoon CRM")
st, d = tri("GET", "/programs/bluemoon-crm", student)
prog = d.get("data", {})
check("scope lists in and out", len(prog["program"]["inScope"]) > 0 and len(prog["program"]["outOfScope"]) > 0)
check("hall of fame present", isinstance(prog.get("hallOfFame"), list))
check("student gets no admin settings", prog.get("settings") is None)
st, d = tri("GET", "/programs/other", student)
check("unknown program -> 404", st == 404)

# ------------------------------------------------------------ labels, scope, points
print("\n[2] Admin labels, scope and points")
st, d = tri("GET", "/leaderboard", student)
P0 = next((r["points"] for r in d["data"]["leaderboard"] if r["username"] == "student"), 0)
rid = file_report(student, "injection-xss", "Cross-Site Scripting",
                  "Stored XSS in ticket description runs script for the next viewer")
for label in ["TRIAGE_IN_PROGRESS", "NEEDS_MORE_INFO", "TRIAGED", "RESOLVED", "CLOSED"]:
    st, d = tri("POST", f"/queue/{rid}/decide", admin,
                {"action": label, "ratedSeverity": "medium", "scope": "in_scope", "autoFix": False})
    check(f"admin sets label {label}", st == 200 and d["data"]["report"]["status"] == label, f"{st} {d}")
r = d["data"]["report"]
check("in scope label stored", r["scope"] == "in_scope")
check("points awarded at rated severity (25)", r["points"] == 25, str(r["points"]))
st, d = tri("POST", f"/queue/{rid}/decide", admin, {"action": "RESOLVED", "scope": "out_of_scope"})
check("out of scope costs 1 point", d["data"]["report"]["points"] == -1 and d["data"]["report"]["scope"] == "out_of_scope")
st, d = tri("POST", f"/queue/{rid}/decide", admin, {"action": "RESOLVED", "scope": "bogus"})
check("invalid scope rejected -> 400", st == 400)
st, d = tri("POST", f"/queue/{rid}/decide", student, {"action": "RESOLVED"})
check("student cannot set labels -> 403", st == 403)
st, d = tri("GET", "/leaderboard", student)
p_now = next((r["points"] for r in d["data"]["leaderboard"] if r["username"] == "student"), 0)
check("out-of-scope report takes 1 point off the standings", p_now == P0 - 1, f"before={P0} now={p_now}")

# ------------------------------------------------------------ closed + publish
print("\n[3] Close and publish to Hacktivity")
tri("POST", f"/queue/{rid}/decide", admin, {"action": "TRIAGED", "scope": "in_scope", "autoFix": False})
st, d = tri("POST", f"/reports/{rid}/publish", admin)
check("cannot publish before Closed -> 409", st == 409)
tri("POST", f"/queue/{rid}/decide", admin, {"action": "CLOSED", "scope": "in_scope", "autoFix": False})
st, d = tri("POST", f"/reports/{rid}/publish", student)
check("student cannot publish -> 403", st == 403)
st, d = tri("POST", f"/reports/{rid}/publish", admin)
check("admin publishes a Closed report", st == 200 and d["data"]["report"]["published"] is True, f"{st} {d}")
st, d = tri("GET", "/hacktivity", student)
ids = [x["id"] for x in d["data"]["reports"]]
check("published report appears in Hacktivity", rid in ids)
st, d = tri("GET", f"/hacktivity/{rid}", student)
rep = d.get("data", {}).get("report", {})
check("anyone signed in can read the full report", st == 200 and rep.get("steps") and rep.get("impact") and rep.get("remediation"))
check("public view hides email and internal fields",
      "reporterEmail" not in rep and "timeline" not in rep and "reporterUsername" in rep)
st, d = tri("POST", f"/queue/{rid}/decide", admin, {"action": "TRIAGED", "autoFix": False})
check("moving off Closed withdraws it", st == 200 and d["data"]["report"]["published"] is False)
st, d = tri("GET", f"/hacktivity/{rid}", student)
check("withdrawn report is gone from Hacktivity -> 404", st == 404)

# ------------------------------------------------------------ profile + hall of fame
print("\n[4] Leaderboard, profiles and Hall of Fame")
st, d = tri("GET", "/leaderboard", student)
row = d["data"]["leaderboard"][0]
check("leaderboard shows username and name", "username" in row and "name" in row and "email" not in row, str(row))
st, d = tri("GET", f"/users/{row['username']}/profile", admin)
p = d.get("data", {}).get("profile", {})
check("profile has points, rank, accepted and hall of fame",
      st == 200 and p.get("points", 0) > 0 and p.get("rank") == 1 and "hallOfFame" in p and "findings" in p, str(p)[:200])
check("profile hides email", "email" not in p)
st, d = tri("GET", "/users/nobody-here/profile", student)
check("unknown user -> 404", st == 404)
st, d = tri("GET", "/users/..%2F..%2Fx/profile", student)
check("hostile username -> 404", st == 404)
st, d = tri("GET", "/programs/bluemoon-crm", student)
hof = d["data"]["hallOfFame"]
check("hall of fame lists the researcher", any(h["username"] == row["username"] for h in hof))

# ------------------------------------------------------------ auto-fix in the CRM
print("\n[5] Triage fixes the CRM bug automatically")
st, n_before = sqli_union()
check("CRM SQL injection works before triage", st == 200 and n_before > 0, f"{st} rows={n_before}")
rid2 = file_report(student, "injection-sqli", "SQL Injection",
                   "SQL injection in leads search lets a student dump the users table")
st, d = tri("GET", "/programs/bluemoon-crm", admin)
check("admin sees the advanced auto-fix setting (default on)", d["data"]["settings"] == {"autoFix": True}, str(d["data"].get("settings")))
st, d = tri("POST", f"/queue/{rid2}/decide", admin, {"action": "TRIAGED", "ratedSeverity": "critical", "scope": "in_scope"})
fx = d["data"]["report"]["autoFix"]
check("auto-fix ran and reports success", st == 200 and fx and fx["status"] == "applied", str(fx))
st, fixes = call(CRM, "GET", "/api/v1/fixes", crm_student)
sqli = [f for f in fixes["data"]["fixes"] if f["id"] == "sqli"][0]
check("CRM marks the SQL injection as fixed", sqli["status"] == "fixed" and sqli["reportId"] == rid2, str(sqli))
st, n_after = sqli_union()
check("the same UNION exploit now returns nothing", st == 200 and n_after == 0, f"{st} rows={n_after}")
q = urllib.parse.quote("'")
st, d = call(CRM, "GET", "/api/v1/leads?search=" + q, crm_student)
check("quote no longer breaks the query", st == 200)
st, d = call(CRM, "GET", "/api/v1/leads", crm_student)
check("normal CRM use still works", st == 200 and len(d["data"]["leads"]) > 0)
# other classes stay vulnerable
st, d = call(CRM, "POST", "/api/v1/system/shell", crm_student, {"command": "id"})
check("an unrelated bug (shell) is still open", d.get("success") is True)
# idempotent
st, d = tri("POST", f"/queue/{rid2}/decide", admin, {"action": "TRIAGED", "scope": "in_scope"})
check("triaging again reports already fixed", d["data"]["report"]["autoFix"]["status"] == "already")

# switch off: option respected
print("\n[6] The advanced option can be turned off")
st, d = tri("PATCH", "/programs/bluemoon-crm/settings", student, {"autoFix": False})
check("student cannot change the setting -> 403", st == 403)
st, d = tri("PATCH", "/programs/bluemoon-crm/settings", admin, {"autoFix": False})
check("admin turns auto-fix off", st == 200 and d["data"]["settings"]["autoFix"] is False)
rid3 = file_report(student, "injection-xss", "Cross-Site Scripting",
                   "Stored XSS in ticket title executes in the ticket list for staff")
st, d = tri("POST", f"/queue/{rid3}/decide", admin, {"action": "TRIAGED", "ratedSeverity": "medium"})
check("triage with auto-fix off leaves the CRM alone", d["data"]["report"]["autoFix"] is None)
st, fixes = call(CRM, "GET", "/api/v1/fixes", crm_student)
xss = [f for f in fixes["data"]["fixes"] if f["id"] == "xss"][0]
check("XSS still vulnerable in the CRM", xss["status"] == "vulnerable")
st, d = tri("POST", f"/queue/{rid3}/decide", admin, {"action": "TRIAGED", "autoFix": True})
check("per-report override fixes it anyway", d["data"]["report"]["autoFix"]["status"] == "applied")
st, d = call(CRM, "POST", "/api/v1/tickets", crm_student, {"title": "<img src=x onerror=1>", "description": "<script>alert(1)</script>"})
tk = d["data"]["ticket"]
check("CRM now escapes stored XSS", "<" not in tk["title"] and "<" not in tk["description"], f"{tk['title']} | {tk['description']}")
tri("PATCH", "/programs/bluemoon-crm/settings", admin, {"autoFix": True})

# unmapped class
rid4 = file_report(student, "ssrf", "Server-Side Request Forgery",
                   "SSRF through a webhook URL reaches internal metadata services")
st, d = tri("POST", f"/queue/{rid4}/decide", admin, {"action": "TRIAGED", "autoFix": True})
check("class with no automatic fix says so", d["data"]["report"]["autoFix"]["status"] == "unmapped")

# fix API is protected
print("\n[7] CRM fix API is protected")
st, d = call(CRM, "POST", "/api/v1/admin/fixes/apply", crm_student, {"fixIds": ["rce"]})
check("student cannot apply a fix -> 403", st == 403)
st, d = call(CRM, "POST", "/api/v1/admin/fixes/apply", None, {"fixIds": ["rce"]}, {"X-Lab-Token": "wrong"})
check("wrong lab token rejected", st in (401, 403))
st, d = call(CRM, "POST", "/api/v1/admin/fixes/apply", None, {"fixIds": ["nonsense"]}, {"X-Lab-Token": LAB_TOKEN})
check("unknown fix id rejected -> 400", st == 400)

call(CRM, "POST", "/api/v1/admin/fixes/reset", headers={"X-Lab-Token": LAB_TOKEN})
st, d = call(CRM, "GET", "/api/v1/fixes", crm_student)
check("lab reset puts every bug back", all(f["status"] == "vulnerable" for f in d["data"]["fixes"]))

print("\n" + "=" * 70)
print(f"RESULT: {passed} passed, {failed} failed")
print("=" * 70)
sys.exit(1 if failed else 0)
