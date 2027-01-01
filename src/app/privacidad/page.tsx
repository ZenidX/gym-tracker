import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacidad · Gym" };

const CONTACT = "hola@zenidx.com";

const SECTIONS: [string, string][] = [
  ["Qué se guarda", "Tu nombre, tu email, tu contraseña cifrada y lo que apuntas tú: entrenos, planes, ejercicios propios, altura, peso y medidas. Si creas un perfil, también tu usuario, a quién sigues, tus me gusta y tus comentarios. Si activas los avisos, también la dirección que da tu navegador para mandártelos. El peso y las medidas son opcionales."],
  ["Para qué", "Solo para que la app funcione: enseñarte tus entrenos, tu progreso y qué te toca. No se venden, no hay publicidad ni seguimiento, y no se usan para nada más."],
  ["Con qué permiso", "Guardamos los datos de la cuenta para darte el servicio que pides al registrarte, y el peso y las medidas porque decides apuntarlos. Puedes borrarlos cuando quieras."],
  ["Quién puede verlos", "Mientras no crees un perfil, solo tú. Si lo creas, quien tiene cuenta puede encontrar tu usuario, tu nombre y tu descripción. Con perfil privado, tus entrenos los ve solo la gente que aceptes; con perfil público, cualquiera que tenga cuenta. Se ven ejercicios, kilos, repeticiones, fecha y duración, nunca tu email, tus medidas ni tus notas. Puedes ocultar un entreno, bloquear a alguien o quitar tu perfil cuando quieras. Quien la administra ve tu nombre, tu email y cuánta actividad tienes, y se encarga del servidor donde está todo."],
  ["Dónde están", "En un servidor alquilado a Arsys. La conexión pasa por Cloudflare, que protege la web y puede tratar tu dirección IP. Si activas los avisos, llegan a través del servicio de tu navegador (Google, Apple, Mozilla o Microsoft), con el contenido cifrado."],
  ["Cuánto tiempo", "Mientras tengas cuenta. Si la borras en Ajustes, se borran tus datos de la app; en las copias de seguridad pueden quedar hasta que se renueven."],
  ["Cookies", "Una sola, la que mantiene tu sesión abierta. El reloj de descanso se guarda en tu propio navegador."],
  ["Tus derechos", "En Ajustes puedes corregir, descargar y borrar tus datos. También puedes pedirlo por email, u oponerte o limitar su uso, y reclamar ante la Agencia Española de Protección de Datos (aepd.es)."],
  ["Edad", "Hay que tener al menos 14 años para crear una cuenta."],
];

export default function PrivacidadPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-bold tracking-tight">Privacidad</h1>
      <p className="text-ink-300">
        El responsable de gym.zenidx.com es ZenidX. Para cualquier duda sobre tus datos, escribe a{" "}
        <a href={`mailto:${CONTACT}`} className="text-lime-accent hover:underline">
          {CONTACT}
        </a>
        .
      </p>
      {SECTIONS.map(([title, text]) => (
        <section key={title}>
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-1 text-sm text-ink-300">{text}</p>
        </section>
      ))}
      <Link href="/" className="inline-block text-sm font-medium text-lime-accent hover:underline">
        Volver
      </Link>
    </main>
  );
}
