"""
Class-sized load test: N students behind ONE IP address (like a campus lab) sign up, log in, submit a report
through the live Drive check and read pages, then the brute-force limiter is checked.

  set -a; . deploy/.env; set +a
  POC_TEST_LINK='https://drive.google.com/file/d/<id>/view?usp=sharing'  N=60 python3 triage-portal/tests/load_class.py
"""
import json, os, sys, time, secrets, statistics, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

T = os.environ.get("TRIAGE_URL", "http://127.0.0.1:3003")
N = int(os.environ.get("N", "60"))
WORKERS = int(os.environ.get("WORKERS", "20"))
LINK = os.environ["POC_TEST_LINK"]  # a public Google Drive video you own
PW = secrets.token_hex(8)
RUN = secrets.token_hex(2)
P = F = 0


def call(m, p, tok=None, b=None):
    data = json.dumps(b).encode() if b is not None else None
    r = urllib.request.Request(T + p, data=data, method=m)
    if data:
        r.add_header("Content-Type", "application/json")
    if tok:
        r.add_header("Authorization", "Bearer " + tok)
    t0 = time.time()
    try:
        with urllib.request.urlopen(r, timeout=90) as x:
            return x.status, json.loads(x.read() or b"{}"), time.time() - t0
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read() or b"{}"), time.time() - t0
        except Exception:
            return e.code, {}, time.time() - t0
    except Exception as e:  # noqa: BLE001
        return 0, {"err": str(e)}, time.time() - t0


def ok(name, cond, detail=""):
    global P, F
    if cond:
        P += 1
        print("  PASS", name)
    else:
        F += 1
        print("  FAIL", name, "|", str(detail)[:200])


def pct(xs, q):
    xs = sorted(xs)
    return xs[min(len(xs) - 1, int(len(xs) * q))] if xs else 0


body = lambda i: {"programId": "bluemoon-crm", "title": f"SQL injection in leads search exposes table number {i}", "vrtId": "injection-sqli", "vrtName": "SQL Injection",
                  "claimedSeverity": "high", "assetType": "api", "assetUrl": "http://host/api/v1/leads", "pocUrl": LINK,
                  "description": "The search parameter of the leads endpoint is concatenated into a SQL query, so a crafted value returns every row instead of none.",
                  "steps": "1. Log in as a student\n2. GET /api/v1/leads?search=x' OR '1'='1' -- -\n3. Every lead is returned instead of none.",
                  "impact": "Any signed-in user can read whole tables, including account data.", "remediation": "Use parameterised queries."}

print(f"\nLoad test: {N} students, one IP, {WORKERS} at a time")
names = [f"cls{RUN}{i:03d}" for i in range(N)]


def student(i):
    out = {}
    s, d, t = call("POST", "/api/v1/auth/register", b={"username": names[i], "password": PW, "firstName": f"S{i}"})
    out["signup"] = (s, t)
    tok = d.get("data", {}).get("token")
    s, d, t = call("POST", "/api/v1/auth/login", b={"username": names[i], "password": PW})
    out["login"] = (s, t)
    tok = d.get("data", {}).get("token") or tok
    s, d, t = call("POST", "/api/v1/triage/reports", tok, body(i))
    out["submit"] = (s, t, d.get("error", {}).get("code"))
    reads = []
    for path in ["/me", "/stats", "/reports", "/leaderboard", "/hacktivity", "/programs"]:
        s, _, t = call("GET", "/api/v1/triage" + path, tok)
        reads.append((s, t))
    out["reads"] = reads
    return out


t0 = time.time()
with ThreadPoolExecutor(WORKERS) as ex:
    res = list(ex.map(student, range(N)))
wall = time.time() - t0
print(f"  wall time {wall:.1f}s for {N} students")
for step in ("signup", "login", "submit"):
    codes = [r[step][0] for r in res]
    lat = [r[step][1] for r in res]
    bad = {c: codes.count(c) for c in set(codes) if c not in (200, 201)}
    ok(f"{step}: all succeeded (p50 {pct(lat, .5):.2f}s p95 {pct(lat, .95):.2f}s max {max(lat):.2f}s)", not bad, f"errors {bad} {[r[step][2] for r in res if len(r[step])>2 and r[step][0] not in (200,201)][:3]}")
reads = [x for r in res for x in r["reads"]]
bad = {c: [x[0] for x in reads].count(c) for c in set(x[0] for x in reads) if c != 200}
ok(f"{len(reads)} page reads all 200 (p95 {pct([x[1] for x in reads], .95):.2f}s)", not bad, bad)

print("\nQueue and standings with the whole class in it")
s, d, _ = call("POST", "/api/v1/auth/login", b={"username": os.environ["TRIAGE_ADMIN_USERNAME"], "password": os.environ["TRIAGE_ADMIN_PASSWORD"]})
admin = d["data"]["token"]
s, d, t = call("GET", "/api/v1/triage/queue?status=SUBMITTED&limit=100", admin)
ok(f"admin queue loads ({len(d.get('data', {}).get('reports', []))} on page) in {t:.2f}s", s == 200 and t < 3, (s, t))
s, d, t = call("GET", "/api/v1/triage/admin/users", admin)
ok(f"Users tab lists {len(d.get('data', {}).get('users', []))} accounts in {t:.2f}s", s == 200 and len(d["data"]["users"]) >= N, (s, t))

print("\nBrute-force protection that does not hurt classmates")
victim = names[0]
codes = [call("POST", "/api/v1/auth/login", b={"username": victim, "password": "wrong-guess-" + str(k)})[0] for k in range(14)]
ok("guessing one account is stopped (429 after 10 failures)", codes[:10] == [401] * 10 and 429 in codes[10:], codes)
s, _, _ = call("POST", "/api/v1/auth/login", b={"username": names[1], "password": PW})
ok("another student on the same IP can still log in", s == 200, s)
s, _, _ = call("POST", "/api/v1/auth/login", b={"username": victim, "password": PW})
ok("(the guessed account is paused for a while, by design)", s in (200, 429), s)

print(f"\nRESULT: {P} passed, {F} failed")
sys.exit(1 if F else 0)
