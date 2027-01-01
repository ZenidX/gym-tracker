import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Imagen Docker mínima: .next/standalone + estáticos
  output: "standalone",
  serverExternalPackages: ["mongoose", "bcryptjs", "web-push"],
  // Sin caché: si no, un móvil seguiría con los avisos de una versión anterior.
  headers: async () => [{ source: "/sw.js", headers: [{ key: "cache-control", value: "no-cache" }] }],
};

export default nextConfig;
