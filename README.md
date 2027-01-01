# gym.zenidx.com

App de entrenamiento: registro de sesiones, rutinas, progreso y medidas corporales.
Multiusuario con login propio (no va detrás de tinyauth).

## Stack

- Next.js 16 (App Router, Turbopack) + TypeScript + Tailwind v4
- MongoDB (el `mongo` compartido de zenidx-linux, replica set `rs0`, DB `gym`)
- Auth propia: JWT HS256 firmado con `jose` en cookie httpOnly + bcrypt
- Recharts para las gráficas
- Docker multi-stage (`output: "standalone"`), Traefik como proxy

## Estructura

```
src/
  app/                         lo que Next obliga a tener aquí: páginas y API
    login|registro/            público
    (app)/                     shell con sesión: hoy, entrenar, rutinas, historial…
    api/                       auth, exercises, routines, workouts, runs, stats…
  domain/                      reglas del entrenamiento; no importa nada de fuera
  application/                 casos de uso y puertos; solo conoce domain
  infrastructure/              todo lo que toca el exterior
    ui/                        componentes de React y formatos de pantalla
    http/                      respuestas de la API y cliente del navegador
    auth/                      sesión y permisos
    persistence/mongoose/      conexión, esquemas y repositorios
    catalog/                   catálogo de ejercicios, fotos y siembra
    hevy/                      importador
    container.ts               qué adaptador implementa cada puerto
  proxy.ts                     protege todo salvo login/registro (lo exige Next)
```

### Funcionalidad menos obvia

- **Gente** (`social` en domain y application): perfiles, seguir, me gusta, comentarios y copiar un
  entreno como plan. Sin perfil no se ve nada de nadie ni de ti. Quién ve qué se decide solo en
  `src/domain/services/social/access.ts`; notas, RPE y medidas nunca salen hacia otra persona.

- **Avisos en el móvil** (`notifications` en application, `public/sw.js`): fin del descanso y novedades de
  Gente, por Web Push. El descanso lo cuenta el servidor, porque con el móvil bloqueado el navegador
  para la página. Se guarda en Mongo y se retoma al arrancar (`src/instrumentation.ts`). Las claves se
  crean solas la primera vez (colección `pushkeys`): si se pierden, hay que activar cada móvil otra vez.
  Los temporizadores viven en el proceso, así que la app tiene que correr en un solo contenedor.

- **Progresión automática** (`src/domain/services/training/progression-service.ts`): doble progresión. Al cargar
  una sesión desde rutina, cada ejercicio se prellena mirando las dos últimas veces
  que se hizo: si se cerraron todas las series en el tope del rango sube el peso
  (salto según carga: 1 / 2,5 / 5 kg), si se está dentro del rango pide una
  repetición más, y con dos sesiones seguidas por debajo del mínimo propone una
  descarga del 10%. La razón se guarda en `suggestion` y se muestra en la sesión.
- **Catálogo de ejercicios**: los **873** de
  [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Unlicense,
  dominio público), con sus nombres originales en inglés. `src/infrastructure/catalog/catalog.json`
  los trae normalizados a la taxonomía de la app (17 grupos musculares, equipo,
  categoría, nivel, mecánica) y `catalog-seed.ts` los siembra por `slug`. Subir
  `CATALOG_VERSION` fuerza la re-siembra.
  - **Búsqueda bilingüe**: 82 entradas llevan alias en español
    (`ALIASES_BY_SLUG`), así "sentadilla" encuentra *Barbell Squat* y "pec deck"
    encuentra *Butterfly*. Ampliar por ahí cuando falte alguno.
  - **Foto en la sesión**: cada bloque de ejercicio lleva una miniatura de 44 px
    que despliega una banda de 150 px al tocarla (una a la vez, estado local).
    Se eligió sobre la banda siempre visible por el coste de scroll: 0 px por
    defecto frente a +132 px por ejercicio.
  - **La ficha nunca navega durante un entreno**: el nombre del ejercicio abre
    `ExerciseSheet` sobre la sesión (`GET /api/exercises/[id]`). Antes era un
    enlace con `target="_blank"`, que en el móvil cambia de página y deja al
    usuario sin vuelta al entrenamiento. El cierre va SIEMPRE por
    `history.back()`, así el gesto de atrás cierra la hoja en lugar de salir;
    `onClose` se guarda en una ref porque como dependencia del efecto
    remontaba el listener en cada render y descuadraba el historial.
  - `BackLink` hace lo propio en las páginas de detalle: `router.back()` si hay
    historial, y el destino fijo si se entró directo.
  - **Puntos clave** propios en español para 62 básicos; el resto muestra los
    pasos del dataset (en inglés), que no son traducción sino el texto original.
  - **Las 1746 fotos (101 MB) NO van en la imagen**: viven en
    `/home/zenidx/gym-media/ejercicios` del host y se montan de solo lectura en
    `/app/public/media/ejercicios` (ver `compose.yml`). Para repoblarlas:
    `curl` de cada ruta de `images[]` contra
    `raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/`.
- **Importador de Hevy** (`src/infrastructure/hevy/hevy.ts`): parsea el CSV de exportación (una
  fila por serie, fechas tipo `22 Dec 2025, 08:00`), mapea nombres al catálogo en
  español y crea como propios los que no reconoce. Idempotente por
  `(usuario, startedAt)`. Además reconstruye rutinas: Hevy no las exporta, pero
  guarda el nombre de la rutina en cada sesión, así que cada título recurrente se
  convierte en un día usando la mediana de series de las últimas 5 sesiones.

- **Hoy** (`/`): lo que toca según lo último que se acabó (días de la rutina
  activa y, si está marcado, carrera), con las cargas de hoy y las de la última
  vez, la semana y la evolución de los ejercicios principales. Las cargas salen
  de `SessionPlanner`, el mismo que precarga la sesión.
- **Historial importado**: `POST /api/routines/:id/align-history` pasa las
  sesiones de Hevy al formato del plan (día, nombres y circuitos) sin tocar
  series, cargas ni fechas. `?dryRun=1` lo ensaya. Se aplica solo al importar.
- **Sesión guiada**: una serie por pantalla; el orden sale de
  `src/domain/services/training/session-order.ts`. Al lado, toda la sesión.
- **Menú**: Hoy, Mi plan y Progreso (con historial y medidas); el resto, en Ajustes.
- **Circuitos**: los ejercicios seguidos con el mismo `block` se hacen uno tras
  otro; el descanso de cada uno manda (15 s entre ejercicios, 2 min al cerrar la
  vuelta) y el temporizador dice cuál es el siguiente. Se editan en la rutina.
- **Calentamiento** por día de rutina (`days[].warmup`): texto y vídeo, plegado
  al principio de la sesión. No se registra.
- **Vuelta tras un parón**: con 4 semanas sin hacer un ejercicio se propone el
  85 % de la última carga, y con 8 o más, el 70 %.
- **Carrera** (`/carrera`, plan en `src/domain/value_objects/training/run-plan.ts`): 12 sesiones por
  intervalos. Se guardan ya terminadas (`POST /api/runs`), aunque haya una sesión
  de fuerza abierta. Una carrera a medias queda en el historial, pero no marca el
  día como hecho.
- **Rutina «Preparación física»**: `scripts/build-preparation-routine.mjs`.

### Entrenador (Claude Code)

Mismo patrón que el agente de CoorDUAL: **la web nunca ejecuta a Claude**. `POST
/api/coach` inserta el mensaje en `coach_mensajes` y el worker del host
(`gym-coach-worker.service`) lo recoge y lanza un turno en su contenedor:

```
web  ──insert──▶  gym.coach_mensajes  ──polling 10s──▶  worker.sh (host)
                                                          │
                                          docker compose run --rm gym-coach
                                                          │
                        dossier.mjs (solo datos de ESE userId) → claude -p → respuesta
```

- **Auth**: credencial OAuth de la suscripción de Claude Code, en el volumen
  `agent_agent-home` que se **comparte** con el agente de CoorDUAL. Compartirlo es
  deliberado: el refresh token rota, y dos copias independientes se invalidarían
  entre sí. Si Claude responde `Not logged in`, hay que rehacer `/login` una vez
  en ese volumen (portal `/terminal` de CoorDUAL o `docker exec` en `claude-work`).
- **Aislamiento**: el agente no consulta Mongo por su cuenta; `dossier.mjs` arma
  un markdown filtrado por `userId`, así que un turno no puede alcanzar los datos
  de otra cuenta.
- **Sin mongosh** en el contenedor: la build actual peta bajo Node 22
  (`logging_2.getAiAgent is not a function`); se usa el driver (`msg.mjs`).
- **Solo admins**: cada turno consume la suscripción del dueño de la instancia,
  no una API key por usuario. Cambiar `coachAllowed()` en `src/app/api/coach/route.ts`.
- Un turno a la vez por usuario, con rescate: un mensaje pendiente de más de 10
  minutos se da por perdido para no bloquear la conversación.

Ficheros en `agent/`: `Dockerfile`, `compose.yml`, `worker.sh`, `turno.sh`,
`dossier.mjs`, `msg.mjs`, `gym-coach-worker.service`. En el host viven en
`~/agent/gym/` con su propio `.env` (solo `MONGODB_URI`).

## Arquitectura (DDD hexagonal, en migración)

Desde el 22-ago-2026 el backend se está pasando a DDD con la convención de
CoorDUAL/Pactum: `src/{domain,application,infrastructure}`, entidades con
constructor privado + `create()`/`reconstitute()`, **datos en snake_case y
métodos en camelCase**, puertos `…RepositoryPort` y casos de uso con
dependencias inyectadas.

```
src/
  domain/          entities/<bc>/  value_objects/<bc>/  services/<bc>/
  application/     use_cases/<bc>/  ports/<bc>/  dtos/<bc>/  errors.ts
  infrastructure/  persistence/mongoose/  container.ts
```

**Estado**: el BC `training` (workouts + rutinas) está migrado; sus 9 endpoints
son ya bordes finos que traducen petición → caso de uso → DTO. Pendientes
`catalog`, `identity`, `body`, `coaching`, las estadísticas, el importador de
Hevy y las 9 páginas de servidor que aún consultan Mongoose directamente.

Lo que la migración ya ha comprado, y no es teórico:

- **`Workout` protege sus invariantes**: "finalizado" exige `finished_at`
  (un documento sin él se rechaza al leerlo), y `totalVolume`/`totalSets` los
  calcula el agregado — un cliente que mande `totalVolume: 999999` se ignora.
- **`RoutineDay` no existe sin id**, que es justo el fallo que hacía arrancar
  Push al pulsar Pull. El repositorio genera el id que falte al leer, así que
  ninguna rutina vuelve a quedar con días indistinguibles.
- **`WorkoutSet.isEffective`** define en un solo sitio qué serie cuenta
  (hecha y no calentamiento); antes esa regla estaba repetida en utils, en los
  endpoints y en el dossier del entrenador.
- **La progresión es un servicio de dominio**, no una función suelta: sigue
  siendo testeable sin base de datos.
- Las listas **omiten documentos corruptos** en vez de tumbar la respuesta
  entera; `findById` sí propaga, porque ahí el usuario pidió ESE.

### Trampa: escribir rutinas con el driver, no con Mongoose

Los días de una rutina son subdocumentos y su `_id` lo genera el **esquema de
Mongoose**. Un script que escriba `routines.days` con el driver nativo los deja
sin `_id`, y entonces `String(d._id) === dayId` compara `"undefined"` con
`"undefined"`: **cualquier día arrancaba el primero**. Pasó de verdad — la rutina
sembrada por script empezaba Push aunque pulsaras Pull.

Defensa actual: el lookup exige que el `_id` exista (`d._id && String(d._id) === dayId`)
y la UI manda además `dayIndex`, que identifica el día por posición pase lo que
pase. Si tocas rutinas por script, hazlo por la API o genera tú los `_id`.

### Modelo de datos

| Colección | Contenido |
|---|---|
| `users` | email, hash de contraseña, nombre, altura, rutina activa |
| `exercises` | catálogo global (`userId: null`, ~70 ejercicios sembrados) + propios |
| `routines` | rutina → días → ejercicios con series/reps/descanso objetivo |
| `workouts` | sesión: estado (`activo`/`finalizado`), ejercicios, series, volumen |
| `bodylogs` | un registro por día: peso, % graso, medidas |

El catálogo se siembra solo (idempotente) al primer login/registro: añadir entradas
en `src/infrastructure/catalog/catalog.json` y reiniciar basta.

## Desarrollo

```bash
npm install
cp .env.example .env.local     # apuntar MONGODB_URI a un mongo accesible
npm run dev
```

Para un MongoDB local rápido: `docker run -d -p 27017:27017 mongo:7` y
`MONGODB_URI=mongodb://localhost:27017/gym`. Las fotos de los ejercicios no están
en el repo (ver *Catálogo de ejercicios*): sin ellas la app funciona igual, solo
sin miniaturas.

## Pruebas

`npm test`: dominio y casos de uso con repositorios en memoria, sin servidor.

## Despliegue

`deploy/deploy.sh` corre en el servidor: recibe un `git archive` por stdin,
construye, levanta y, si la app no responde, vuelve a la versión anterior.

Imagen Docker multi-stage (`Dockerfile`, `output: "standalone"`) detrás de
Traefik; `compose.yml` es el de la instancia de gym.zenidx.com y sirve de
ejemplo (labels de Traefik, red de Mongo y montaje de las fotos).

## Roles

`users.role` es `user` o `admin`. **El primer usuario que se registra en una base
vacía queda como admin**; el resto entran como `user`. Un admin ve `/admin`
(enlace en el sidebar y en Ajustes): lista de usuarios con su actividad, promover
o degradar, y borrar una cuenta con todos sus datos en cascada.

Salvaguardas: no se puede degradar al último admin ni borrarse a uno mismo desde
el panel. Las rutas `/api/admin/*` responden 401 sin sesión y 403 a usuarios
normales; `/admin` redirige al dashboard si no eres admin.

## Notas

- `SIGNUP_CODE` en el `.env` del host limita quién puede crear cuenta. Si se
  borra la variable, el registro queda abierto.
- Las contraseñas de usuario se guardan con bcrypt (coste 12); la cookie de sesión
  dura 30 días.
