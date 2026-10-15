# Entrenador Claude Code de gym.zenidx.com (zenidx-linux).
# Un turno = una invocación: `docker compose run --rm gym-coach`.
FROM node:22-slim

# Sin mongosh a propósito: su build actual peta bajo Node 22
# ("logging_2.getAiAgent is not a function"). Mongo se toca con el driver.
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && npm install -g @anthropic-ai/claude-code

WORKDIR /app
RUN npm install mongodb@6

COPY dossier.mjs msg.mjs turno.sh /app/
RUN chmod +x /app/turno.sh

# Mismo uid que el volumen de credenciales compartido con el agente de CoorDUAL
# (agent_agent-home), para que Claude pueda leer y refrescar el token OAuth.
RUN useradd -m -u 1001 agent || true
USER agent

ENTRYPOINT ["bash", "/app/turno.sh"]
