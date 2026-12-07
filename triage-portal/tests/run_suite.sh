#!/bin/bash
# Runs the triage API suites against a fresh MySQL database (okami_triage_test).
# Needs the private MariaDB:  db/start-db.sh
# usage: tests/run_suite.sh [suite.py ...]      (default: all suites that do not need the CRM)
set -e
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
PORT="${TRIAGE_TEST_PORT:-3012}"
SUITES=("$@"); [ ${#SUITES[@]} -eq 0 ] && SUITES=(test_triage.py e2e_triage.py test_poc_attach.py)
for s in "${SUITES[@]}"; do
  "$ROOT/db/reset-db.sh" okami_triage_test
  (cd "$HERE/../server" && MYSQL_DATABASE=okami_triage_test POC_VERIFY=off PORT=$PORT TRIAGE_DATA_DIR="${TMPDIR:-/tmp}/triage-test-data" node server.js >"${TMPDIR:-/tmp}/triage-test.log" 2>&1 &)
  for i in $(seq 1 40); do curl -s "localhost:$PORT/api/v1/health" >/dev/null && break; sleep 0.5; done
  printf "%-22s" "$s"
  TRIAGE_API="http://localhost:$PORT" python3 "$HERE/$s" 2>&1 | grep -E "RESULT" | tr '\n' ' '; echo
  kill "$(ss -ltnp "sport = :$PORT" | grep -oP 'pid=\K[0-9]+' | head -1)" 2>/dev/null || true; sleep 1
done
