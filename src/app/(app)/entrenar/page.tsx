import { redirect } from "next/navigation";

/** Elegir entrenamiento vive en la portada; se conserva la ruta por los enlaces antiguos. */
export default function EntrenarPage() {
  redirect("/");
}
