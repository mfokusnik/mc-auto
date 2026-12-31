#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if ! docker info >/dev/null 2>&1; then
  echo 'Docker недоступен. Проверьте docker info и журнал создания Codespace.' >&2
  exit 1
fi
docker compose config -q
docker compose up -d --build || { docker compose ps -a; docker compose logs --tail 50 db site; exit 1; }
for attempt in {1..60}; do
  if docker compose exec -T site python -c "from urllib.request import urlopen; urlopen('http://127.0.0.1:8000/health',timeout=3)" 2>/dev/null; then
    echo 'Сайт готов на порту 8080. Для админки откройте /admin.'
    exit 0
  fi
  sleep 2
done
docker compose ps -a
docker compose logs --tail 60 db site
exit 1
