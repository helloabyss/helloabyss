#!/usr/bin/env bash
# Creates roles, databases and extensions. Needs a Postgres superuser.
# Default: run psql as the local `postgres` OS user. Set PG_SUPERUSER_URL to use a URL instead.
set -euo pipefail

run() {
  if [ -n "${PG_SUPERUSER_URL:-}" ]; then psql "$PG_SUPERUSER_URL" -v ON_ERROR_STOP=1 -q "$@"
  elif [ "$(id -u)" = "0" ]; then su postgres -c "psql -v ON_ERROR_STOP=1 -q $(printf '%q ' "$@")"
  else sudo -u postgres psql -v ON_ERROR_STOP=1 -q "$@"; fi
}

run -c "DO \$\$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='prism_owner') THEN CREATE ROLE prism_owner LOGIN PASSWORD 'prism_owner' BYPASSRLS; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='prism_app') THEN CREATE ROLE prism_app LOGIN PASSWORD 'prism_app' NOSUPERUSER NOBYPASSRLS; END IF;
END \$\$;"

for db in prism prism_test; do
  if ! run -tAc "SELECT 1 FROM pg_database WHERE datname='$db'" | grep -q 1; then
    run -c "CREATE DATABASE $db OWNER prism_owner"
  fi
  run -d "$db" -c "CREATE EXTENSION IF NOT EXISTS vector; CREATE EXTENSION IF NOT EXISTS pgcrypto;"
done
echo "roles + databases ready (prism, prism_test)"
