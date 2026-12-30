/**
 * Identifica lo que hay desplegado. Cada despliegue arranca un proceso nuevo, así
 * que basta con la hora de arranque; en globalThis porque Next puede cargar este
 * módulo más de una vez.
 */
const store = globalThis as typeof globalThis & { __gymVersion?: string };

export const appVersion = (): string => (store.__gymVersion ??= String(Date.now()));
