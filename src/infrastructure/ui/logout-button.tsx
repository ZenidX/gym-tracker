"use client";

import { useState } from "react";
import { api } from "@/infrastructure/http/client";
import { cx } from "@/infrastructure/ui/format";
import { IconLogout } from "./icons";

export function LogoutButton({ className = "btn-ghost" }: { className?: string }) {
  const [failed, setFailed] = useState(false);

  async function logout() {
    setFailed(false);
    try {
      await api("/api/auth/logout", { method: "POST" });
      // Carga entera: que no quede en memoria nada de quien sale.
      location.assign("/login");
    } catch {
      setFailed(true);
    }
  }

  return (
    <button onClick={logout} className={cx(className, "shrink-0")}>
      <IconLogout className="h-5 w-5" />
      {failed ? "No ha salido, prueba otra vez" : "Cerrar sesión"}
    </button>
  );
}
