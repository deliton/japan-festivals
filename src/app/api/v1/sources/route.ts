import { listSources } from "@/lib/credits";
import { database } from "@/lib/db";

export const dynamic = "force-static";

export const GET = () => Response.json({ items: listSources(database()) });
