/**
 * Lectura/escritura del mensaje del turno, con el driver de Mongo.
 *
 * Antes esto lo hacía mongosh, pero la versión que instala npm peta bajo Node 22
 * ("logging_2.getAiAgent is not a function"). El driver ya está en el contenedor
 * para el dossier, así que una pieza menos.
 *
 *   node msg.mjs start  <msgId> <tmpDir>
 *   node msg.mjs finish <msgId> <tmpDir> <ok|error>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MongoClient, ObjectId } from "mongodb";

const [, , cmd, msgId, tmp, estado] = process.argv;
if (!cmd || !msgId || !tmp) {
  console.error("uso: node msg.mjs <start|finish> <msgId> <tmpDir> [estado]");
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("falta MONGODB_URI");
  process.exit(1);
}

const client = new MongoClient(uri);
await client.connect();
const db = client.db();
const _id = new ObjectId(msgId);

if (cmd === "start") {
  const m = await db.collection("coach_mensajes").findOne({ _id });
  if (!m) {
    console.error("mensaje no encontrado");
    await client.close();
    process.exit(1);
  }
  await db.collection("coach_mensajes").updateOne({ _id }, { $set: { estado: "corriendo" } });
  const chat = await db.collection("coach_chats").findOne({ _id: m.userId });

  writeFileSync(join(tmp, "userid"), m.userId.toString());
  writeFileSync(join(tmp, "texto"), m.texto ?? "");
  writeFileSync(join(tmp, "sesion"), chat?.claude_session_id ?? "");
} else if (cmd === "finish") {
  const respuesta = readFileSync(join(tmp, "respuesta"), "utf8");
  const sesion = readFileSync(join(tmp, "nueva_sesion"), "utf8").trim();
  const userId = readFileSync(join(tmp, "userid"), "utf8").trim();

  await db.collection("coach_mensajes").updateOne(
    { _id },
    { $set: { estado: estado ?? "error", respuesta, respondido_at: new Date() } },
  );
  if (sesion) {
    await db
      .collection("coach_chats")
      .updateOne(
        { _id: new ObjectId(userId) },
        { $set: { claude_session_id: sesion, actualizado_at: new Date() } },
        { upsert: true },
      );
  }
  console.log(`TURNO ${estado}`);
} else {
  console.error(`comando desconocido: ${cmd}`);
  await client.close();
  process.exit(1);
}

await client.close();
