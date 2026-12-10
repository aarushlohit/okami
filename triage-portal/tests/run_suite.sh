#!/bin/bash
# Runs the triage API suites against a fresh MySQL database (okami_triage_test).
# Needs the private MariaDB:  db/start-db.sh   (it also writes .db/credentials.env, which this script loads)
# usage: tests/run_suite.sh [suite.py ...]      (default: all suites that do not need the CRM)
# Every run makes up its own passwords; nothing here is a real credential.
set -e
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
CRED="${OKAMI_DB_HOME:-$ROOT/.db}/credentials.env"
[ -f "$CRED" ] || { echo "run db/start-db.sh first (creates $CRED)"; exit 1; }
set -a; . "$CRED"; set +a
PORT="${TRIAGE_TEST_PORT:-3012}"
rand() { head -c 12 /dev/urandom | od -An -tx1 | tr -d ' \n'; }
export TEST_PASSWORD="$(rand)" TRIAGE_ADMIN_PW="$(rand)" TRIAGE_ADMIN_USERNAME=admin
export CRM_TEST_USER="${CRM_TEST_USER:-sam.rivera}" CRM_TEST_PW="${CRM_TEST_PW:-${CRM_STAFF_PASSWORD:-welcome123}}"   # the CRM has no signup: use the weak staff login
export TRIAGE_API="http://localhost:$PORT" CRM_API="${CRM_API:-http://localhost:3001}"
SUITES=("$@"); [ ${#SUITES[@]} -eq 0 ] && SUITES=(test_triage.py e2e_triage.py test_poc_attach.py test_strikes.py)
for s in "${SUITES[@]}"; do
  "$ROOT/db/reset-db.sh" okami_triage_test
  (cd "$HERE/../server" && MYSQL_DATABASE=okami_triage_test POC_VERIFY=off PORT=$PORT TRIAGE_ADMIN_PASSWORD="$TRIAGE_ADMIN_PW" TRIAGE_DATA_DIR="${TMPDIR:-/tmp}/triage-test-data" node server.js >"${TMPDIR:-/tmp}/triage-test.log" 2>&1 &)
  for i in $(seq 1 40); do curl -s "localhost:$PORT/api/v1/health" >/dev/null && break; sleep 0.5; done
  python3 "$HERE/bootstrap.py" >/dev/null
  printf "%-22s" "$s"
  python3 "$HERE/$s" 2>&1 | grep -E "RESULT|Traceback|Error|assert" | tr '\n' ' '; echo
  kill "$(ss -ltnp "sport = :$PORT" | grep -oP 'pid=\K[0-9]+' | head -1)" 2>/dev/null || true; sleep 1
done
