import { handler, ok } from "@/infrastructure/http/api";
import { appVersion } from "@/infrastructure/http/version";

export const dynamic = "force-dynamic";

export const GET = handler(async () => ok({ version: appVersion() }));
