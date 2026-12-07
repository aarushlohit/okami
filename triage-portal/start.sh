#!/bin/bash
# Starts Blue Moon Crowd Triage: API on :3002, website on :3003.
set -e
cd "$(dirname "${BASH_SOURCE[0]}")"
[ -n "$SKIP_DB_START" ] || ../db/start-db.sh   # private MariaDB on 127.0.0.1:3307 (skip if MYSQL_* points elsewhere: SKIP_DB_START=1)
[ -d server/node_modules ] || (cd server && npm install)
[ -d web/node_modules ] || (cd web && npm install)
trap 'kill 0' EXIT
(cd server && node server.js) &
(cd web && npx vite --port 3003) &
echo "Triage site: http://localhost:3003  (admin@okami.ai/admin123, student@okami.ai/student123)"
wait
