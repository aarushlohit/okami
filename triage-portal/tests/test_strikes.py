#!/usr/bin/env python3
"""
Blue Moon strikes test: an out-of-scope decision costs the reporter 1 point; the 5th one
bans the account; only an admin can unban it, and the strike count then starts again.

Needs the triage API (TRIAGE_API, default http://localhost:3002) with POC_VERIFY=off.
"""
import json, os, sys, time, urllib.request, urllib.error

TEST_PW = os.environ["TEST_PASSWORD"]
ADMIN_USER = os.environ.get("TRIAGE_ADMIN_USERNAME", "admin")
ADMIN_PW = os.environ["TRIAGE_ADMIN_PW"]

TRI = os.environ.get("TRIAGE_API", "http://localhost:3002")
passed = failed = 0


def call(method, path, token=None, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(TRI + path, data=data, method=method)
    r.add_header("Accept", "application/json")
    if data:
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


def tri(m, p, t=None, b=None):
    return call(m, "/api/v1/triage" + p, t, b)


def check(name, cond, detail=""):
    global passed, failed
    if cond:
        passed += 1
        print(f"  PASS  {name}")
    else:
        failed += 1
        print(f"  FAIL  {name}  {detail}")


def login(user, pw):
    return call("POST", "/api/v1/auth/login", body={"username": user, "password": pw})


def file_report(tok, n):
    body = {
        "title": f"Out of scope finding number {n} against the marketing site",
        "vrtId": "injection-xss", "vrtName": "Cross-Site Scripting", "claimedSeverity": "low",
        "assetType": "web", "assetUrl": "http://example.com/page",
        "pocUrl": "https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view?usp=sharing",
        "description": "A reflected parameter on a page that is not part of the program is echoed back without encoding at all.",
        "steps": "1. Open the page\n2. Add the payload to the query string\n3. The payload appears unencoded in the response body.",
        "impact": "Script runs in the visitor's browser, but the site is not in scope for this program at all.",
        "remediation": "Encode output.",
    }
    st, d = tri("POST", "/reports", tok, body)
    assert st == 201, (st, d)
    rid = d["data"]["report"]["id"]
    tri("PATCH", f"/reports/{rid}", tok, {"resubmit": True})
    return rid


print("\nBlue Moon strikes test")
name = "strike" + str(int(time.time()) % 100000)
st, d = call("POST", "/api/v1/auth/register", body={"username": name, "password": TEST_PW, "firstName": "Strike"})
check("register test reporter", st == 201, f"{st} {d}")
tok = d["data"]["token"]
uid = d["data"]["user"]["id"]
admin = login(ADMIN_USER, ADMIN_PW)[1]["data"]["token"]
analyst = login("analyst", TEST_PW)[1]["data"]["token"]

st, d = tri("GET", "/me", tok)
check("new reporter starts with 0 strikes", d["data"]["strikes"] == 0 and d["data"]["strikeLimit"] == 5, str(d))

for n in range(1, 6):
    rid = file_report(tok, n)
    st, d = tri("POST", f"/queue/{rid}/decide", analyst, {"action": "NOT_APPLICABLE", "scope": "out_of_scope"})
    ok = st == 200
    check(f"out-of-scope report {n} costs -1 point", ok and d["data"]["report"]["points"] == -1, f"{st} {d}")
    if n < 5:
        check(f"  strikes = {n}, not banned yet", d["data"]["reporterStrikes"] == n and d["data"]["reporterBanned"] is False, str(d["data"]))
        st, _ = tri("GET", "/me", tok)
        check("  reporter can still use the site", st == 200)
    else:
        check("  5th strike bans the reporter", d["data"]["reporterBanned"] is True, str(d["data"]))

st, d = tri("GET", "/leaderboard", admin)
row = [r for r in d["data"]["leaderboard"] if r["username"] == name]
check("standings show -5 points", row and row[0]["points"] == -5, str(row))
st, d = tri("GET", "/me", tok)
check("banned token is refused -> 403 ACCOUNT_BANNED", st == 403 and d["error"]["code"] == "ACCOUNT_BANNED", f"{st} {d}")
st, d = login(name, TEST_PW)
check("banned login refused -> 403 ACCOUNT_BANNED", st == 403 and d["error"]["code"] == "ACCOUNT_BANNED", f"{st} {d}")
st, d = login(name, TEST_PW + "x")
check("wrong password still 401 (ban not leaked)", st == 401)

print("\n[admin dashboard]")
st, d = tri("GET", "/admin/users", analyst)
check("analyst cannot list users -> 403", st == 403)
st, d = tri("POST", f"/admin/users/{uid}/unban", analyst)
check("analyst cannot unban -> 403", st == 403)
st, d = tri("POST", f"/admin/users/{uid}/unban", tok)
check("banned user cannot unban self -> 403", st == 403)
st, d = tri("GET", "/admin/users", admin)
me = [u for u in d["data"]["users"] if u["id"] == uid]
check("admin sees the banned user with 5 strikes", me and me[0]["banned"] and me[0]["strikes"] == 5, str(me))
check("banned users are listed first", d["data"]["users"][0]["banned"])
st, d = tri("POST", f"/admin/users/{uid}/unban", admin)
check("admin unbans", st == 200, f"{st} {d}")
st, d = tri("POST", f"/admin/users/{uid}/unban", admin)
check("unbanning twice -> 409", st == 409)
st, d = tri("POST", "/admin/users/nope/unban", admin)
check("unknown user -> 404", st == 404)
st, d = login(name, TEST_PW)
check("unbanned user can log in again", st == 200, f"{st} {d}")
tok = d["data"]["token"]
st, d = tri("GET", "/me", tok)
check("strikes start again from 0", d["data"]["strikes"] == 0, str(d))
rid = file_report(tok, 6)
st, d = tri("POST", f"/queue/{rid}/decide", analyst, {"action": "NOT_APPLICABLE", "scope": "out_of_scope"})
check("one more out-of-scope report is strike 1, no instant re-ban", d["data"]["reporterStrikes"] == 1 and d["data"]["reporterBanned"] is False, str(d["data"]))
st, d = tri("POST", f"/queue/{rid}/decide", analyst, {"action": "TRIAGED", "scope": "in_scope", "ratedSeverity": "low", "autoFix": False})
check("moving it back in scope lifts the penalty (+10 points)", d["data"]["report"]["points"] == 10 and d["data"]["reporterStrikes"] == 0, str(d["data"]))
st, d = tri("GET", "/audit", admin)
acts = [e["action"] for e in d["data"]["entries"]]
check("ban and unban are in the audit log", "USER_BANNED" in acts and "USER_UNBANNED" in acts)

print("\n" + "=" * 70)
print(f"RESULT: {passed} passed, {failed} failed")
print("=" * 70)
sys.exit(1 if failed else 0)
