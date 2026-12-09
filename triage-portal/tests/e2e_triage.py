#!/usr/bin/env python3
"""End-to-end lifecycle + persistence check for Blue Moon Crowd Triage."""
import os
import json
import subprocess
import urllib.request
import urllib.error

TEST_PW = os.environ["TEST_PASSWORD"]
ADMIN_USER = os.environ.get("TRIAGE_ADMIN_USERNAME", "admin")
ADMIN_PW = os.environ["TRIAGE_ADMIN_PW"]

BASE = os.environ.get("TRIAGE_API", "http://localhost:3002")


def req(method, path, token=None, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(BASE + path, data=data, method=method)
    r.add_header("Accept", "application/json")
    if data:
        r.add_header("Content-Type", "application/json")
    if token:
        r.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(r, timeout=15) as resp:
            return resp.status, json.loads(resp.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"raw": raw}


def login(email, pwd):
    st, d = req("POST", "/api/v1/auth/login", body={"email": email, "password": pwd})
    return d["data"]["token"] if st == 200 else None


ok = 0
bad = 0


def check(name, cond, detail=""):
    global ok, bad
    if cond:
        ok += 1
        print(f"  PASS  {name}")
    else:
        bad += 1
        print(f"  FAIL  {name}  {detail}")


print("=" * 70)
print("E2E LIFECYCLE")
print("=" * 70)

student = login("student@okami.ai", TEST_PW)
STUDENT_ID = req("GET", "/api/v1/auth/me", token=student)[1]["data"]["user"]["id"]  # the real id, nothing is seeded
admin = login(ADMIN_USER, ADMIN_PW)

# Baseline so the point assertions are relative, not absolute — the DB
# persists across runs and earlier suites already award points.
st, base_stats = req("GET", "/api/v1/triage/stats", token=student)
baseline_points = base_stats.get("data", {}).get("myPoints", 0)

report = {
    "title": "IDOR in deal detail exposes other organisations revenue",
    "claimedSeverity": "high",
    "assetType": "api",
    "assetUrl": "http://localhost:3001/api/v1/deals/1",
    "pocUrl": "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view?usp=sharing",
    "description": (
        "The deal endpoint returns records belonging to other organisations without "
        "checking object ownership against the session organisation, so any signed-in "
        "user can read revenue figures they should never see."
    ),
    "steps": (
        "1. Sign in as student A\n"
        "2. GET /api/v1/deals/1\n"
        "3. Observe another organisation's revenue figures\n"
        "4. Increment the id to enumerate every deal record"
    ),
    "impact": "Any authenticated user can read every deal record across organisations, exposing revenue and customer data.",
    "remediation": "Enforce org-scoped ownership checks on every object read.",
}

print("\n[1] Student submits")
st, d = req("POST", "/api/v1/triage/reports", token=student, body=report)
rid = d.get("data", {}).get("report", {}).get("id", "")
check("created 201", st == 201, f"got {st}")
check("quality 100", d.get("data", {}).get("quality", {}).get("score") == 100)

print("\n[2] Reporter cannot self-approve")
st, _ = req("POST", f"/api/v1/triage/queue/{rid}/decide", token=student,
            body={"action": "RESOLVED", "ratedSeverity": "critical"})
check("self-decide -> 403", st == 403, f"got {st}")

print("\n[3] Mass assignment via PATCH (on a DRAFT)")
draft = dict(report)
draft["status"] = "DRAFT"
st, d = req("POST", "/api/v1/triage/reports", token=student, body=draft)
draft_id = d.get("data", {}).get("report", {}).get("id", "")
check("draft created", st == 201, f"got {st}")
st, d = req("PATCH", f"/api/v1/triage/reports/{draft_id}", token=student,
            body={**report, "points": 9999, "status": "RESOLVED",
                  "reporterId": "hax", "ratedSeverity": "critical"})
r = d.get("data", {}).get("report", {})
check("patch accepted on draft", st == 200, f"got {st}")
check("points still 0", r.get("points") == 0, str(r.get("points")))
check("status still DRAFT", r.get("status") == "DRAFT", str(r.get("status")))
check("reporterId unchanged", r.get("reporterId") == STUDENT_ID, str(r.get("reporterId")))
check("ratedSeverity still null", r.get("ratedSeverity") is None, str(r.get("ratedSeverity")))

print("\n[4] Analyst triages -> RESOLVED / critical")
st, d = req("POST", f"/api/v1/triage/queue/{rid}/decide", token=admin,
            body={"action": "RESOLVED", "ratedSeverity": "critical",
                  "note": "Reproducible. Good impact statement.",
                  "internalNote": "FLAG_INTERNAL_ONLY"})
r = d.get("data", {}).get("report", {})
check("status RESOLVED", r.get("status") == "RESOLVED", str(r.get("status")))
check("rated critical", r.get("ratedSeverity") == "critical", str(r.get("ratedSeverity")))
check("points 100 (derived)", r.get("points") == 100, str(r.get("points")))

print("\n[5] Data minimisation on read")
st, d = req("GET", f"/api/v1/triage/reports/{rid}", token=student)
blob = json.dumps(d)
check("reporter sees analyst note", "Reproducible" in blob)
check("reporter CANNOT see internal note", "FLAG_INTERNAL_ONLY" not in blob)
st, d = req("GET", f"/api/v1/triage/reports/{rid}", token=admin)
check("analyst sees own internal note", "FLAG_INTERNAL_ONLY" in json.dumps(d))

print("\n[6] Reporter cannot edit a triaged report")
st, _ = req("PATCH", f"/api/v1/triage/reports/{rid}", token=student,
            body={"title": "sneaky edit"})
check("post-triage edit -> 409", st == 409, f"got {st}")

print("\n[7] Leaderboard")
st, d = req("GET", "/api/v1/triage/leaderboard", token=student)
lb = d.get("data", {}).get("leaderboard", [])
row = next((x for x in lb if x.get("reporterId") == STUDENT_ID), None)
check("student appears on leaderboard", row is not None, str(lb))
if row:
    check("points at least baseline + 100", row.get("points", 0) >= baseline_points + 100,
          f"{row.get('points')} vs baseline {baseline_points}")
    check("username and name shown, no email", "username" in row and "name" in row and "email" not in row, str(row))

print("\n[8] Stats reflect the award")
st, d = req("GET", "/api/v1/triage/stats", token=student)
after = d.get("data", {}).get("myPoints", 0)
check("myPoints grew by exactly 100", after == baseline_points + 100,
      f"{after} vs baseline {baseline_points}")

print("\n" + "=" * 70)
print(f"RESULT: {ok} passed, {bad} failed")
print("=" * 70)

with open("/tmp/triage_rid.txt", "w") as f:
    f.write(rid)
print(f"rid saved for persistence test: {rid}")

# --- teardown --------------------------------------------------------
# Drop the throwaway reports this run created so the demo queue and the
# next run start from the seeded state.
print("\n[9] Teardown")
st, d = req("POST", "/api/v1/admin/triage/reset", token=admin)
check("demo data restored", st == 200, f"got {st} {d}")

print("\n" + "=" * 70)
print(f"RESULT: {ok} passed, {bad} failed")
print("=" * 70)

raise SystemExit(1 if bad else 0)
