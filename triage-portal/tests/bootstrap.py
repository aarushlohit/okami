#!/usr/bin/env python3
"""
Creates the accounts the suites sign in with, on a fresh database. Nothing is seeded by the app,
so the tests make their own: a reporter `student` and an analyst `analyst`, both with TEST_PASSWORD
(a random value that run_suite.sh generates for each run). With CRM_API set it also registers
`student` in the CRM lab.

  TRIAGE_API, TRIAGE_ADMIN_USERNAME, TRIAGE_ADMIN_PW, TEST_PASSWORD   (all required except the URLs)
"""
import json, os, sys, urllib.request, urllib.error


def call(base, method, path, token=None, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(base + path, data=data, method=method)
    r.add_header("Content-Type", "application/json")
    if token:
        r.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(r, timeout=20) as resp:
            return resp.status, json.loads(resp.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode())
        except Exception:
            return e.code, {}


TRI = os.environ.get("TRIAGE_API", "http://localhost:3002")
PW = os.environ["TEST_PASSWORD"]
st, d = call(TRI, "POST", "/api/v1/auth/login", body={"username": os.environ.get("TRIAGE_ADMIN_USERNAME", "admin"), "password": os.environ["TRIAGE_ADMIN_PW"]})
if st != 200:
    sys.exit(f"bootstrap: admin login failed ({st}); is TRIAGE_ADMIN_PW the password the server started with?")
admin = d["data"]["token"]
for name, first in (("student", "Test"), ("analyst", "Analyst")):
    st, d = call(TRI, "POST", "/api/v1/auth/register", body={"username": name, "password": PW, "firstName": first})
    if st == 409:
        st, d = call(TRI, "POST", "/api/v1/auth/login", body={"username": name, "password": PW})
    if st not in (200, 201):
        sys.exit(f"bootstrap: could not create {name}: {st} {d}")
    if name == "analyst":
        st, d = call(TRI, "POST", f"/api/v1/triage/admin/users/{d['data']['user']['id']}/role", admin, {"role": "analyst"})
        if st != 200:
            sys.exit(f"bootstrap: could not promote analyst: {st} {d}")
crm = os.environ.get("CRM_API")
if crm:
    st, d = call(crm, "POST", "/api/v1/auth/register", body={"username": os.environ["CRM_TEST_USER"], "password": PW, "firstName": "Test", "lastName": "Student"})
    if st not in (200, 201, 400, 409):
        sys.exit(f"bootstrap: CRM student: {st} {d}")
print("bootstrap: fixtures ready")
