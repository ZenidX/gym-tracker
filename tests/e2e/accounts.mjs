// Varias cuentas contra la app construida y un Mongo vacío: nadie ve ni toca lo
// de otra persona. Crea y borra cuentas, así que solo corre en GitHub Actions.
import assert from "node:assert/strict";
import { createECDH, randomBytes } from "node:crypto";
import { test } from "node:test";

assert.ok(process.env.CI, "Solo en CI: escribe en la base de datos que tenga delante");
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
let ip = 1;

class Person {
  cookie = "";
  ip = `10.0.0.${ip++}`;
  constructor(name) {
    this.name = name;
    this.email = `${name}@example.test`;
    this.password = `${name}-password`;
  }
  async call(method, path, body) {
    const res = await fetch(BASE + path, {
      method, redirect: "manual",
      headers: { cookie: this.cookie, "cf-connecting-ip": this.ip, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.getSetCookie().find((c) => c.startsWith("gym_session="));
    if (set) this.cookie = set.split(";")[0];
    const text = await res.text();
    let data = text;
    try { data = JSON.parse(text); } catch {}
    return { status: res.status, data, text };
  }
  async ok(method, path, body) {
    const r = await this.call(method, path, body);
    assert.ok(r.status < 300, `${this.name} ${method} ${path}: ${r.status} ${r.text.slice(0, 200)}`);
    return r.data;
  }
  async denied(method, path, body, codes = [403, 404]) {
    const r = await this.call(method, path, body);
    assert.ok(codes.includes(r.status), `${this.name} ${method} ${path}: esperaba ${codes}, llegó ${r.status}`);
  }
  register() {
    return this.call("POST", "/api/auth/register", { name: this.name, email: this.email, password: this.password, accept: true });
  }
  login(password = this.password) {
    return this.call("POST", "/api/auth/login", { email: this.email, password });
  }
}

const root = new Person("root");
const ana = new Person("ana");
const bea = new Person("bea");
const own = {};

test("cada cual se registra y solo la primera cuenta administra", async () => {
  assert.equal((await root.call("POST", "/api/auth/register", { name: "root", email: root.email, password: root.password })).status, 422, "sin aceptar la política no hay cuenta");
  for (const p of [root, ana, bea]) assert.equal((await p.register()).status, 200);
  assert.equal((await new Person("ana").register()).status, 409);
  assert.equal((await root.ok("GET", "/api/auth/me")).role, "admin");
  assert.equal((await ana.ok("GET", "/api/auth/me")).role, "user");
});

test("el plan de inicio queda creado y activo", async () => {
  own.routine = (await ana.ok("POST", "/api/routines/starter")).id;
  assert.equal((await ana.ok("GET", "/api/auth/me")).activeRoutineId, own.routine);
  assert.deepEqual(await bea.ok("GET", "/api/routines"), []);
});

test("nadie ve ni toca lo de otra persona", async () => {
  own.workout = (await ana.ok("POST", "/api/workouts", { routineId: own.routine, dayIndex: 0 })).id;
  const day = await ana.ok("GET", `/api/routines/${own.routine}`);
  own.exercise = (await ana.ok("POST", "/api/exercises", { name: "Secreto de Ana", muscleGroup: "pecho" })).id;
  own.body = (await ana.ok("POST", "/api/body", { date: new Date().toISOString(), weightKg: 61.5 })).id;
  await ana.ok("PATCH", `/api/workouts/${own.workout}`, {
    status: "finalizado",
    exercises: [{ exerciseId: day.days[0].exercises[0].exerciseId, name: "Sentadilla", sets: [{ reps: 10, weight: 20, done: true }] }],
  });

  await bea.denied("GET", `/api/workouts/${own.workout}`);
  await bea.denied("PATCH", `/api/workouts/${own.workout}`, { title: "robado" });
  await bea.denied("DELETE", `/api/workouts/${own.workout}`);
  await bea.denied("GET", `/api/routines/${own.routine}`);
  await bea.denied("PATCH", `/api/routines/${own.routine}`, { name: "robada" });
  await bea.denied("DELETE", `/api/routines/${own.routine}`);
  await bea.denied("POST", "/api/workouts", { routineId: own.routine, dayIndex: 0 });
  await bea.denied("GET", `/api/exercises/${own.exercise}`);
  await bea.denied("DELETE", `/api/exercises/${own.exercise}`);
  await bea.denied("DELETE", `/api/body/${own.body}`);
  await bea.denied("GET", "/api/admin/users");
  await bea.denied("POST", `/api/admin/users/${own.routine}/reset`);
  await bea.denied("GET", "/api/coach");

  assert.equal((await bea.ok("GET", "/api/stats/exercise?id=" + day.days[0].exercises[0].exerciseId)).last, null);
  assert.deepEqual(await bea.ok("GET", "/api/body"), []);
  assert.ok(!(await bea.call("GET", "/api/exercises")).text.includes("Secreto de Ana"));
  for (const path of ["/", "/historial", "/ejercicios", "/rutinas", `/historial/${own.workout}`, `/rutinas/${own.routine}`, `/ejercicios/${own.exercise}`]) {
    const { text } = await bea.call("GET", path);
    assert.ok(!text.includes("Secreto de Ana") && !text.includes("Cuerpo entero"), `${path} enseña algo de Ana`);
  }
  assert.equal((await ana.ok("GET", `/api/workouts/${own.workout}`)).title.includes("robado"), false);
});

test("un entreno a medias se puede seguir, y solo lo sigue su dueña", async () => {
  const { days } = await ana.ok("GET", `/api/routines/${own.routine}`);
  const { id } = await ana.ok("POST", "/api/workouts", { routineId: own.routine, dayIndex: 0 });
  const before = await ana.ok("GET", `/api/workouts/${id}`);
  const set = { reps: 10, weight: 20 };
  const save = (second, status) =>
    ana.ok("PATCH", `/api/workouts/${id}`, {
      status,
      exercises: [{ exerciseId: days[0].exercises[0].exerciseId, name: "Sentadilla", sets: [{ ...set, done: true }, { ...set, done: second }] }],
    });
  await save(false, "finalizado");
  await bea.denied("POST", `/api/workouts/${id}/reopen`);
  await ana.ok("POST", `/api/workouts/${id}/reopen`);
  assert.equal((await ana.call("GET", `/entrenar/${id}`)).status, 200);
  await save(true, "finalizado");
  const after = await ana.ok("GET", `/api/workouts/${id}`);
  assert.equal(after.status, "finalizado");
  assert.equal(after.totalSets, 2);
  assert.equal(after.date, before.date);
  await ana.denied("POST", `/api/workouts/${id}/reopen`, undefined, [409]);
  await ana.ok("DELETE", `/api/workouts/${id}`);
});

test("gente: cada cual decide quién ve sus entrenos", async () => {
  const S = "/api/social";
  const id = own.workout;
  const see = `${S}/workouts/${id}`;
  await ana.ok("PATCH", `/api/workouts/${id}`, { notes: "Nota íntima" });

  // Sin perfil no hay nada que ver ni que hacer.
  await bea.denied("GET", `${S}/feed`);
  assert.ok((await bea.call("GET", "/gente")).text.includes("Elige con qué nombre"));
  await bea.denied("PUT", `${S}/profile`, { username: "a b", name: "Bea", isPrivate: false }, [422]);
  await bea.ok("PUT", `${S}/profile`, { username: "bea", name: "Bea", isPrivate: false });
  await bea.denied("GET", see);
  await ana.ok("PUT", `${S}/profile`, { username: "Ana", name: "Ana", isPrivate: true });
  await root.denied("PUT", `${S}/profile`, { username: "ana", name: "Otra", isPrivate: true }, [409]);
  assert.ok((await root.call("GET", "/gente")).text.includes('value="root"'), "propone un usuario");

  // Privado: se encuentra a la persona, no sus entrenos.
  assert.equal((await bea.ok("GET", `${S}/people?q=ana`))[0].username, "ana");
  assert.equal((await bea.ok("GET", `${S}/people/ana`)).canSee, false);
  assert.equal((await bea.ok("POST", `${S}/people/ana/follow`)).follow, "pendiente");
  const hiddenFromBea = async () => {
    await bea.denied("GET", see);
    await bea.denied("POST", `${see}/like`);
    await bea.denied("POST", `${see}/comments`, { text: "hola" });
    await bea.denied("POST", `${see}/copy`);
    assert.ok(!(await bea.ok("GET", `${S}/feed`)).items.some((w) => w.id === id));
    assert.deepEqual((await bea.ok("GET", `${S}/feed?de=ana`)).items, []);
    assert.equal((await bea.call("GET", `/entreno/${id}`)).text.includes("Cuerpo entero"), false);
  };
  await hiddenFromBea();
  await bea.denied("GET", "/perfil/ana/seguidores", undefined, [404]);

  // Aceptada: lo ve, sin notas, y puede reaccionar y copiarlo.
  await ana.ok("POST", `${S}/people/bea/follower`);
  const shared = await bea.call("GET", see);
  assert.equal(shared.status, 200);
  assert.ok(!shared.text.includes("Nota íntima") && !shared.text.includes(ana.email) && !shared.text.includes("rpe"));
  assert.ok((await bea.ok("GET", `${S}/feed`)).items.some((w) => w.id === id));
  await bea.ok("POST", `${see}/like`);
  await bea.ok("POST", `${see}/like`);
  await bea.ok("POST", `${see}/comments`, { text: "¡Buena!" });
  const mine = await ana.ok("GET", see);
  assert.deepEqual([mine.workout.likes, mine.comments.length], [1, 1]);
  await root.denied("DELETE", `${S}/comments/${mine.comments[0].id}`);
  const copy = await bea.ok("POST", `${see}/copy`);
  assert.equal((await bea.ok("GET", `/api/routines/${copy.id}`)).days[0].exercises.length, 1);
  await bea.ok("DELETE", `/api/routines/${copy.id}`);
  await bea.denied("PATCH", see, { hidden: true });
  await bea.denied("PATCH", `/api/workouts/${id}`, { title: "robado" });
  for (const path of ["/gente", "/gente/buscar?q=bea", "/gente/actividad", "/perfil/bea", "/perfil/ana/seguidores", "/ajustes/perfil", "/ajustes", `/entreno/${id}`, `/historial/${id}`]) {
    assert.equal((await ana.call("GET", path)).status, 200, path);
  }

  // «Solo yo», dejar de aceptar y bloquear cierran de verdad.
  await ana.ok("PATCH", see, { hidden: true });
  await hiddenFromBea();
  assert.equal((await ana.ok("GET", see)).workout.hidden, true);
  await ana.ok("PATCH", see, { hidden: false });
  await bea.ok("GET", see);
  await ana.ok("DELETE", `${S}/people/bea/follower`);
  await hiddenFromBea();
  await ana.ok("PUT", `${S}/profile`, { username: "ana", name: "Ana", isPrivate: false });
  await bea.ok("GET", see);
  await ana.ok("POST", `${S}/people/bea/block`);
  await hiddenFromBea();
  await bea.denied("GET", `${S}/people/ana`);
  await ana.denied("GET", `${S}/people/bea`);
  assert.deepEqual(await bea.ok("GET", `${S}/people?q=ana`), []);
  assert.equal((await ana.ok("GET", see)).comments.length, 0);
  await ana.ok("DELETE", `${S}/people/bea/block`);
  await bea.ok("GET", see);

  // Quitar el perfil lo cierra todo y no toca los entrenos.
  await ana.ok("DELETE", `${S}/profile`);
  await hiddenFromBea();
  await ana.ok("GET", `/api/workouts/${id}`);
});

test("la versión no cambia mientras no se despliegue", async () => {
  const { version } = await bea.ok("GET", "/api/version");
  assert.equal((await bea.ok("GET", "/api/version")).version, version);
  assert.ok((await bea.call("GET", "/")).text.includes(version), "la página y la API dicen la misma");
});

test("avisos: cada cual en sus dispositivos, y solo a servicios conocidos", async () => {
  const N = "/api/notifications";
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  const keys = { p256dh: ecdh.getPublicKey("base64url"), auth: randomBytes(16).toString("base64url") };
  const device = { endpoint: "https://fcm.googleapis.com/fcm/send/ci", keys };
  const key = (await ana.ok("GET", `${N}/key`)).publicKey;
  assert.equal(key.length, 87);
  assert.equal((await bea.ok("GET", `${N}/key`)).publicKey, key, "las claves son las mismas para todos");

  for (const endpoint of ["http://fcm.googleapis.com/x", "https://127.0.0.1/x", "https://fcm.googleapis.com.evil.test/x", "https://fcm.googleapis.com:8443/x", "nada"]) {
    await ana.denied("POST", `${N}/devices`, { ...device, endpoint }, [422]);
  }
  await ana.ok("POST", `${N}/devices`, device);
  await bea.denied("POST", `${N}/test`, { endpoint: device.endpoint }, [404]);
  await bea.ok("DELETE", `${N}/devices`, { endpoint: device.endpoint });
  const exported = (await ana.call("GET", "/api/auth/account")).text;
  assert.equal(JSON.parse(exported).pushDevices.length, 1, "bea no ha podido quitárselo");
  assert.ok(!exported.includes(keys.auth) && !exported.includes(device.endpoint));

  const rest = { workoutId: own.workout, inMs: 600_000, next: "Sentadilla" };
  await ana.ok("PUT", `${N}/rest`, rest);
  await ana.ok("PUT", `${N}/rest`, { ...rest, inMs: 500_000 });
  await ana.ok("DELETE", `${N}/rest`);
  await ana.denied("PUT", `${N}/rest`, { ...rest, inMs: 1e9 }, [422]);
  await ana.ok("DELETE", `${N}/devices`, { endpoint: device.endpoint });
  await ana.denied("POST", `${N}/test`, { endpoint: device.endpoint }, [404]);
  await new Person("nadie").denied("PUT", `${N}/rest`, rest, [401]);
  for (const file of ["/sw.js", "/icon-192.png", "/apple-icon.png", "/badge.png"]) {
    assert.equal((await new Person("nadie").call("GET", file)).status, 200, file);
  }
});

test("salir y volver a entrar", async () => {
  await bea.ok("POST", "/api/auth/logout");
  await bea.denied("GET", "/api/auth/me", undefined, [401]);
  assert.equal((await bea.login()).status, 200);
  await bea.ok("GET", "/api/auth/me");
});

test("sin sesión no se entra", async () => {
  const nobody = new Person("nadie");
  await nobody.denied("GET", "/api/workouts", undefined, [401]);
  await nobody.denied("GET", "/", undefined, [307]);
  assert.equal((await nobody.call("GET", "/privacidad")).status, 200);
  assert.equal((await nobody.call("GET", "/registro")).status, 200);
});

test("cambiar la contraseña cierra las otras sesiones", async () => {
  const phone = new Person("bea");
  assert.equal((await phone.login()).status, 200);
  await new Promise((r) => setTimeout(r, 1100));
  await bea.denied("POST", "/api/auth/password", { current: "no-es-esta", next: "otra-password" });
  await bea.ok("POST", "/api/auth/password", { current: bea.password, next: "bea-password-2" });
  await bea.ok("GET", "/api/auth/me");
  await phone.denied("GET", "/api/auth/me", undefined, [401]);
  assert.equal((await phone.login()).status, 401);
});

test("el enlace de recuperación sirve una sola vez", async () => {
  const users = await root.ok("GET", "/api/admin/users");
  const { token } = await root.ok("POST", `/api/admin/users/${users.find((u) => u.email === bea.email).id}/reset`);
  await bea.ok("POST", "/api/auth/reset", { token, password: "bea-password-3" });
  await bea.denied("POST", "/api/auth/reset", { token, password: "bea-password-4" });
  assert.equal((await bea.login("bea-password-3")).status, 200);
});

test("cada cual descarga y borra lo suyo, y nada más", async () => {
  const { text } = await ana.call("GET", "/api/auth/account");
  assert.ok(text.includes("Secreto de Ana") && !text.includes("passwordHash") && !text.includes(bea.email));
  await ana.denied("DELETE", "/api/auth/account", { password: "no-es-esta" });
  await root.denied("DELETE", "/api/auth/account", { password: root.password });
  await ana.ok("DELETE", "/api/auth/account", { password: ana.password });
  assert.equal((await ana.login()).status, 401);
  const left = await root.ok("GET", "/api/admin/users");
  assert.deepEqual(left.map((u) => u.email).sort(), [bea.email, root.email].sort());
});

test("probar contraseñas a ciegas se frena", async () => {
  const thief = new Person("root");
  const codes = [];
  for (let i = 0; i < 12; i++) codes.push((await thief.login("adivino-" + i)).status);
  assert.equal(codes[0], 401);
  assert.equal(codes.at(-1), 429);
});
