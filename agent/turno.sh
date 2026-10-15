#!/bin/bash
# Turno del entrenador (se ejecuta DENTRO del contenedor):
#   docker compose run --rm -e MSG_ID=<id> gym-coach
#
# Lee el mensaje, arma el dossier del usuario, ejecuta `claude -p` (reanudando la
# sesión si la hay) y escribe la respuesta. El texto viaja por ficheros: cero
# problemas de quoting con texto libre. Mongo se toca con msg.mjs (driver), no
# con mongosh.
set -e
cd /app
: "${MSG_ID:?falta MSG_ID}"
: "${MONGODB_URI:?falta MONGODB_URI}"

TMP=$(mktemp -d)
FINISHED=0

# Pase lo que pase, el mensaje no se queda colgado en "corriendo". El borrado del
# temporal vive solo en el trap EXIT: si finish lo borrara, los pasos que aún
# escriben ahí fallarían por debajo.
finish() {
  local estado="$1"
  [ "$FINISHED" = "1" ] && return 0
  [ -f "$TMP/respuesta" ] || echo "El turno falló antes de generar respuesta." > "$TMP/respuesta"
  [ -f "$TMP/nueva_sesion" ] || : > "$TMP/nueva_sesion"
  [ -f "$TMP/userid" ] || : > "$TMP/userid"
  node /app/msg.mjs finish "$MSG_ID" "$TMP" "$estado" || true
  FINISHED=1
}
trap 'finish error; rm -rf "$TMP"' EXIT

# 1) mensaje + usuario + sesión previa
node /app/msg.mjs start "$MSG_ID" "$TMP"
USER_ID=$(cat "$TMP/userid")
SESION=$(cat "$TMP/sesion")

# 2) dossier del usuario (solo sus datos)
node /app/dossier.mjs "$USER_ID" > "$TMP/dossier.md"

# 3) turno
PRIMER=$(cat <<'EOF'
Eres el entrenador personal de esta persona dentro de su app de gimnasio
(gym.zenidx.com). Tienes su historial completo de entrenamientos en el dossier de
abajo: rutina activa, adherencia semanal, series por grupo muscular, progresión por
ejercicio y peso corporal.

Cómo responder:
- En el idioma en que te escriba, por defecto castellano.
- Conciso y accionable: nada de introducciones, disclaimers ni listas de generalidades.
  Habla de SUS números concretos (pesos, series, semanas), no de teoría.
- Si detectas un estancamiento, un desequilibrio de volumen entre grupos o una caída de
  adherencia, dilo aunque no te lo pregunte, con el dato que lo respalda.
- Si te falta un dato para responder bien, dilo en una frase en vez de inventarlo.
- No eres médico: ante dolor o lesión, recomiéndale que lo mire un profesional y no
  improvises diagnósticos.

No tienes que editar ficheros ni ejecutar nada: solo leer el dossier y responder.
EOF
)

set +e
if [ -n "$SESION" ]; then
  claude -p "$(cat "$TMP/texto")" --resume "$SESION" \
    --output-format json --permission-mode bypassPermissions --max-turns 12 \
    > "$TMP/out.json" 2> "$TMP/err"
else
  {
    echo "$PRIMER"
    echo
    echo "--- Dossier ---"
    cat "$TMP/dossier.md"
    echo
    echo "--- Mensaje ---"
    cat "$TMP/texto"
  } > "$TMP/prompt"
  claude -p "$(cat "$TMP/prompt")" \
    --output-format json --permission-mode bypassPermissions --max-turns 12 \
    > "$TMP/out.json" 2> "$TMP/err"
fi
RC=$?
set -e

python3 - "$TMP" <<'PYEOF'
import json, sys, pathlib
tmp = pathlib.Path(sys.argv[1])
try:
    d = json.loads((tmp / "out.json").read_text(encoding="utf-8"))
    text = d.get("result") or ""
    if d.get("is_error") and not text:
        text = "El turno terminó con error y sin texto."
    (tmp / "respuesta").write_text(text or "(sin texto)", encoding="utf-8")
    (tmp / "nueva_sesion").write_text("" if d.get("is_error") else (d.get("session_id") or ""), encoding="utf-8")
except Exception as e:
    err = ""
    try:
        err = (tmp / "err").read_text(encoding="utf-8", errors="replace")[-1200:]
    except OSError:
        pass
    (tmp / "respuesta").write_text(f"ERROR del entrenador: {e}\n{err}", encoding="utf-8")
    (tmp / "nueva_sesion").write_text("", encoding="utf-8")
PYEOF

# 4) respuesta + sesión a Mongo
if [ $RC -eq 0 ] && ! grep -q '"is_error":true' "$TMP/out.json" 2>/dev/null; then
  finish ok
else
  finish error
fi
