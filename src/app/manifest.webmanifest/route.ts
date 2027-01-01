export const dynamic = "force-static";

export function GET() {
  return Response.json({
    name: "Gym · ZenidX",
    short_name: "Gym",
    description: "Registro de entrenamientos, rutinas y progreso",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" },
    ],
  });
}
