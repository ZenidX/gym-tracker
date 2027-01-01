/** Al arrancar el servidor, retoma los descansos que estaban en marcha. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { container } = await import("@/infrastructure/container");
    // Sin esperar: si la base de datos tarda, la web arranca igual.
    void container().notifications.rest.resume().catch((err) => console.error("[push] al arrancar", err));
  }
}
