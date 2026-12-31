#!/usr/bin/env bash
set -euo pipefail
if [ "$(id -u)" != 0 ]; then echo "Run as root"; exit 1; fi
if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
  apt-get update
  apt-get install -y docker.io docker-compose-v2
fi
systemctl enable --now docker
mkdir -p /opt/mc-auto
cd /opt/mc-auto
curl -fsSL https://raw.githubusercontent.com/mfokusnik/mc-auto/main/deploy/compose.yaml -o compose.yaml.new
docker compose -f compose.yaml.new config -q
mv compose.yaml.new compose.yaml
curl -fsSL https://raw.githubusercontent.com/mfokusnik/mc-auto/main/deploy/Caddyfile -o Caddyfile
docker compose pull
docker compose up -d
echo "MC AUTO: http://SERVER_IP/ ; admin: http://SERVER_IP/admin"
