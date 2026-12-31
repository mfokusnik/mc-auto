#!/usr/bin/env bash
set -euo pipefail
if [ "$(id -u)" != 0 ]; then echo "Run as root"; exit 1; fi
if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
  apt-get update
  apt-get install -y docker.io docker-compose-v2
fi
systemctl enable --now docker
apt-get install -y git curl
if [ ! -d /opt/mc-auto/.git ]; then
  git clone https://github.com/mfokusnik/mc-auto.git /opt/mc-auto
else
  git -C /opt/mc-auto pull --ff-only
fi
cd /opt/mc-auto
bash deploy/setup.sh "$@"
