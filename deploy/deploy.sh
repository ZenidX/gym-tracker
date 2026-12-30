#!/bin/bash
# Despliegue de gym. Recibe por stdin un tar del commit (git archive), construye
# la imagen en el host y la levanta. Si la app no responde, vuelve a la imagen y
# al código anteriores y sale con error.
set -euo pipefail
cd /home/zenidx/vps-mirror/apps/gym
exec 9>/tmp/gym-deploy.lock
flock 9

echo "[deploy] recibiendo código"
rm -rf repo.new
mkdir repo.new
tar -x -C repo.new
[ -f repo.new/Dockerfile ] || { echo "[deploy] el paquete no trae Dockerfile" >&2; rm -rf repo.new; exit 1; }
rm -rf repo.prev
[ -d repo ] && mv repo repo.prev
mv repo.new repo

rollback() {
  echo "[deploy] fallo: vuelvo a la versión anterior" >&2
  if [ -d repo.prev ]; then rm -rf repo; mv repo.prev repo; fi
  docker image tag gym:rollback gym:latest
  docker compose up -d --no-build
  exit 1
}

docker image tag gym:latest gym:rollback
echo "[deploy] construyendo"
nice -n 10 docker compose build || rollback
docker compose up -d || rollback

for _ in $(seq 1 30); do
  if docker exec gym wget -q -O /dev/null http://127.0.0.1:3000/login 2>/dev/null; then
    echo "[deploy] OK"
    exit 0
  fi
  sleep 2
done
docker logs --tail 30 gym >&2 || true
rollback
