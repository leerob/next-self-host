#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
if [[ -L .env ]]; then echo 'Refusing a symlinked .env.' >&2; exit 1; fi
if [[ -e .env ]]; then
  echo 'Keeping existing .env. Check required keys against scripts/init-env.sh.'
  exit 0
fi
admin=$(openssl rand -hex 32)
app=$(openssl rand -hex 32)
cron=$(openssl rand -hex 32)
set -C
cat > .env <<ENV
POSTGRES_USER=myuser
POSTGRES_PASSWORD=$admin
POSTGRES_DB=mydatabase
APP_DB_PASSWORD=$app
CRON_SECRET=$cron
DEMO_PUBLIC_KEY=my-secret
NEXT_PUBLIC_SAFE_KEY=safe-key
ENV
