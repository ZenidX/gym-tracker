"use client";

import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";
import { IconLogout } from "./icons";

export function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <button onClick={logout} className="btn-ghost w-full">
      <IconLogout className="h-5 w-5" />
      Cerrar sesión
    </button>
  );
}
