import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Imagen Docker mínima: .next/standalone + estáticos
  output: "standalone",
  serverExternalPackages: ["mongoose", "bcryptjs"],
};

export default nextConfig;
