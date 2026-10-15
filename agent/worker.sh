#!/bin/bash
# Worker del entrenador (zenidx-linux, servicio gym-coach-worker.service):
# vigila `coach_mensajes` de la BD `gym` y por cada mensaje solicitado lanza un
# turno en el contenedor. La web solo inserta mensajes; aquí se ejecuta.
# Serial: un turno a la vez.
set -u
COMPOSE_DIR=/home/zenidx/agent/gym
LOG_DIR=/home/zenidx/agent/logs
mkdir -p "$LOG_DIR"

mongo_eval() {
  docker exec -i mongo sh -c 'mongosh -u root -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --quiet gym' 2>/dev/null
}

while true; do
  # OJO: mongosh por stdin antepone el prompt del REPL en la misma línea del
  # print — no anclar el grep a inicio de línea.
  MSG=$(echo 'const m = db.coach_mensajes.findOneAndUpdate({estado:"solicitado"},{$set:{estado:"asignado"}},{sort:{creado_at:1}}); if (m) print("MSG:" + m._id.toString());' \
    | mongo_eval | grep -oE 'MSG:[0-9a-f]{24}' | head -1 | cut -d: -f2 || true)

  if [ -n "$MSG" ]; then
    echo "$(date -Is) turno $MSG"
    (cd "$COMPOSE_DIR" && docker compose run --rm -e MSG_ID="$MSG" gym-coach) \
      >> "$LOG_DIR/gym-coach.log" 2>&1 \
      || printf 'db.coach_mensajes.updateOne({_id: ObjectId("%s"), estado: {$nin: ["ok","error"]}},{$set:{estado:"error",respuesta:"El turno fallo antes de arrancar (ver ~/agent/logs/gym-coach.log)"}})\n' "$MSG" | mongo_eval > /dev/null
    continue
  fi

  sleep 10
done
