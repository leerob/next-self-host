#!/usr/bin/env bash
# For a dedicated Ubuntu host. Run from a reviewed checkout of your own fork.
set -euo pipefail
cd "$(dirname "$0")"
domain=${1:-}
email=${2:-}
label='[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?'
if [[ ! $domain =~ ^($label\.)+[a-z]{2,63}$ || ${#domain} -gt 253 || ! $email =~ ^[^[:space:]@]+@[^[:space:]@]+$ ]]; then
  echo "Usage: sudo ./deploy.sh app.example.com you@example.com" >&2
  exit 2
fi
if (( EUID != 0 )); then echo 'Run as root on the target server.' >&2; exit 1; fi
# shellcheck source=/dev/null
source /etc/os-release
[[ $ID == ubuntu ]] || { echo 'This installer targets Ubuntu.' >&2; exit 1; }
exec 9>/run/lock/next-self-host.lock
flock -n 9 || { echo 'Another install is running.' >&2; exit 1; }

site=/etc/nginx/conf.d/next-self-host.conf
if [[ -f $site ]] && ! grep -Fq "server_name $domain;" "$site"; then
  echo "This host is already configured for a different domain. Review $site." >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl openssl nginx certbot
if ! command -v docker >/dev/null; then
  install -d -m 0755 /etc/apt/keyrings
  curl -fsSL --retry 3 https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod 0644 /etc/apt/keyrings/docker.asc
  cat > /etc/apt/sources.list.d/docker.sources <<REPO
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: ${UBUNTU_CODENAME:-$VERSION_CODENAME}
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
REPO
  apt-get update
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
docker compose version
systemctl enable --now docker nginx
./scripts/init-env.sh
chmod 600 .env
./update.sh

install -d -m 0755 /var/www/next-acme /etc/letsencrypt/renewal-hooks/deploy
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# Keep the active configuration on disk if a candidate fails validation or reload.
apply_site() {
  sed "s/DOMAIN_NAME/$domain/g" "$@" > "$tmp/site"
  if [[ -f $site ]]; then cp "$site" "$tmp/previous"; fi
  install -m 0644 "$tmp/site" "$site.new"
  mv "$site.new" "$site"
  if ! nginx -t || ! systemctl reload nginx; then
    if [[ -f $tmp/previous ]]; then
      install -m 0644 "$tmp/previous" "$site"
    else
      rm -f "$site"
    fi
    exit 1
  fi
}

# Keep existing TLS online during reruns. Only bootstrap HTTP on first install.
if [[ ! -f $site ]]; then
  apply_site deploy/http.conf
fi
certbot certonly --webroot -w /var/www/next-acme --non-interactive --agree-tos \
  --keep-until-expiring --cert-name "$domain" -d "$domain" --email "$email"
apply_site deploy/http.conf deploy/https.conf
cat > /etc/letsencrypt/renewal-hooks/deploy/next-nginx <<'HOOK'
#!/bin/sh
nginx -t && systemctl reload nginx
HOOK
chmod 0755 /etc/letsencrypt/renewal-hooks/deploy/next-nginx
systemctl enable --now certbot.timer
curl -fsS --retry 3 --max-time 15 --resolve "$domain:443:127.0.0.1" "https://$domain/" -o /dev/null
echo "Ready at https://$domain"
