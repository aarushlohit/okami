#!/bin/bash
# One command to deploy. Needs only Docker (with the compose plugin).
#   deploy/up.sh            build and start everything
#   deploy/up.sh --pull     (any extra args go to `docker compose up`)
# First run writes deploy/.env with fresh random secrets (mode 600). Keep that file; it holds the
# database passwords and the two administrator passwords. No student or analyst accounts are pre-made:
# students sign up on the sites, and the triage admin promotes analysts on the Users tab.
set -e
cd "$(dirname "${BASH_SOURCE[0]}")/.."
ENVF=deploy/.env
detect_ip() {
  local ip=""
  command -v ip >/dev/null 2>&1 && ip="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src") print $(i+1)}' | head -1)"
  [ -z "$ip" ] && ip="$(hostname -I 2>/dev/null | awk '{print $1}')"
  echo "$ip"
}
HOST_IP="$(detect_ip)"; HOST_IP="${HOST_IP:-localhost}"
rand() { head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n'; }
if [ ! -f "$ENVF" ]; then
  umask 077
  ADMIN_PW="$(rand)"; CRM_ADMIN_PW="$(rand)"
  cat > "$ENVF" <<ENV
# Generated $(date -u +%FT%TZ). Do not commit.
MYSQL_ROOT_PASSWORD=$(rand)
CRM_DB_PASSWORD=$(rand)
TRIAGE_DB_PASSWORD=$(rand)
LAB_RO_PASSWORD=$(rand)
LAB_FIX_TOKEN=$(rand)
TRIAGE_JWT_SECRET=$(rand)$(rand)
TRIAGE_ADMIN_USERNAME=${TRIAGE_ADMIN_USERNAME:-admin}
TRIAGE_ADMIN_PASSWORD=$ADMIN_PW
CRM_ADMIN_EMAIL=${CRM_ADMIN_EMAIL:-admin@okami.ai}
CRM_ADMIN_PASSWORD=$CRM_ADMIN_PW

# The two sites listen on the server's IP (plain HTTP, no domain). Open these two ports only to your
# students' addresses in the server firewall (see deploy/README.md). BIND_ADDR=127.0.0.1 = this machine only.
BIND_ADDR=${BIND_ADDR:-0.0.0.0}
CRM_PORT=3000
TRIAGE_PORT=3003
# The server's address as students see it (used for the printed links and CORS). Change it if detection is wrong.
PUBLIC_HOST=$HOST_IP
# nginx is the edge, so the triage API trusts exactly one proxy hop for the client address.
TRUST_PROXY=1
POC_VERIFY=on
ENV
  echo "Created $ENVF with random secrets."
  echo "  Triage admin:  ${TRIAGE_ADMIN_USERNAME:-admin}  /  $ADMIN_PW"
  echo "  CRM admin:     ${CRM_ADMIN_EMAIL:-admin@okami.ai}  /  $CRM_ADMIN_PW"
  echo "  (no student accounts exist: students sign up themselves)"
fi
# The CRM only gets the SHA-256 of the fix token (see docker-compose.yml). Add it to older deploy/.env files too.
if ! grep -q '^LAB_FIX_TOKEN_SHA256=' "$ENVF"; then
  TOK="$(grep '^LAB_FIX_TOKEN=' "$ENVF" | cut -d= -f2-)"
  printf 'LAB_FIX_TOKEN_SHA256=%s\n' "$(printf '%s' "$TOK" | sha256sum | cut -d' ' -f1)" >> "$ENVF"
fi
# Per-challenge flags are HMAC(LAB_FLAG_KEY, id). Keep it stable so flags survive restarts.
grep -q '^LAB_FLAG_KEY=' "$ENVF" || printf 'LAB_FLAG_KEY=%s\n' "$(rand)$(rand)" >> "$ENVF"
# The CRM has no signup. One staff login (sam.rivera@okami.ai) has a common password for students to crack.
if ! grep -q '^CRM_STAFF_PASSWORD=' "$ENVF"; then
  WEAK=(welcome123 password123 letmein123 qwerty123 iloveyou1)
  printf 'CRM_STAFF_PASSWORD=%s\n' "${WEAK[$((RANDOM % ${#WEAK[@]}))]}" >> "$ENVF"
fi
docker compose --env-file "$ENVF" up -d --build "$@"
docker compose --env-file "$ENVF" ps
set -a; . "$ENVF"; set +a
echo
echo "Triage site: http://${PUBLIC_HOST:-localhost}:${TRIAGE_PORT:-3003}"
echo "CRM lab:     http://${PUBLIC_HOST:-localhost}:${CRM_PORT:-3000}"
echo "Logins and secrets are in $ENVF"

