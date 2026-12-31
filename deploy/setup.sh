#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [ "$#" -gt 1 ]; then echo "Usage: bash deploy/setup.sh [domain-or-public-ip]"; exit 1; fi
if [ "$#" -eq 1 ] || [ ! -s deploy/.env ]; then
  address="${1:-$(curl -4fsS --max-time 15 https://api.ipify.org)}"
  if [[ ! "$address" =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*[a-zA-Z0-9]$ ]]; then echo "Invalid hostname or IP"; exit 1; fi
  profile=classic
  if [[ "$address" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then profile=shortlived; fi
  umask 077
  printf 'SITE_ADDRESS=%s\nACME_PROFILE=%s\nHTTPS_ONLY=1\n' "$address" "$profile" > deploy/.env.new
  mv deploy/.env.new deploy/.env
fi
docker compose --env-file deploy/.env -p mc-auto -f deploy/compose.yaml -f deploy/build-local.yaml up -d --build
echo "Site: https://$(sed -n 's/^SITE_ADDRESS=//p' deploy/.env)/"
