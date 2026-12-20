#!/usr/bin/env bash
# Apply the current checkout. Fetch and review changes before running this script.
set -euo pipefail
cd "$(dirname "$0")"
[[ -f .env ]] || { echo 'Initialize .env first with scripts/init-env.sh' >&2; exit 1; }
docker compose config --quiet
# Build first so a failed build leaves the running app alone.
docker compose build --pull
docker compose up --no-build -d --wait --wait-timeout 180
docker compose ps
